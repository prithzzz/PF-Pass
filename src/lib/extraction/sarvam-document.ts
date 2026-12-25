import type { DocumentType } from "@/types";
import {
  DEFAULT_EXTRACTION_LANGUAGE,
  DOCUMENT_EXTRACTION_INSTRUCTIONS,
  DOCUMENT_EXTRACTION_SCHEMAS,
  safeLogEvent,
} from "./extraction-utils";

export const SARVAM_API_BASE_URL = "https://api.sarvam.ai";
export const SARVAM_DOC_AI_EXTRACT_PATH = "/doc-ai/v1/job/extract";

const DEFAULT_INITIAL_POLL_DELAY_MS = 1_000;
const DEFAULT_MAX_POLL_DELAY_MS = 4_000;
const DEFAULT_POLL_BACKOFF_FACTOR = 1.5;
const DEFAULT_MAX_POLL_TIME_MS = 45_000;
const DEFAULT_REQUEST_TIMEOUT_MS = 20_000;

export type SarvamJobStatus =
  | "pending"
  | "accepted"
  | "running"
  | "completed"
  | "partially_completed"
  | "failed"
  | "rejected"
  | "cancelled";

export interface SarvamJobUsage {
  pages_total?: number;
  pages_processed?: number;
  pages_succeeded?: number;
  pages_failed?: number;
}

export interface SarvamJobSubmitResponse {
  job_id: string;
  status: SarvamJobStatus;
}

export interface SarvamJobStatusResponse {
  job_id: string;
  status: SarvamJobStatus;
  pipeline?: string;
  type?: string;
  usage?: SarvamJobUsage;
  created_at?: string;
  updated_at?: string;
}

export interface SarvamFieldAnnotation {
  confidence?: number;
  sources?: Array<{
    page_num?: number;
    document_id?: string;
    filename?: string;
    bbox_norm?: number[];
  }>;
}

export interface SarvamExtractResultsResponse {
  job_id: string;
  type?: string;
  status: SarvamJobStatus;
  usage?: SarvamJobUsage;
  result?: Record<string, unknown> | null;
  annotations?: Record<string, SarvamFieldAnnotation> | null;
}

export class SarvamApiError extends Error {
  readonly code: string;
  readonly httpStatus: number;
  readonly retryable: boolean;
  readonly details?: string;

  constructor(params: {
    message: string;
    code: string;
    httpStatus: number;
    retryable?: boolean;
    details?: string;
  }) {
    super(params.message);
    this.name = "SarvamApiError";
    this.code = params.code;
    this.httpStatus = params.httpStatus;
    this.retryable = params.retryable ?? false;
    this.details = params.details;
  }
}

export interface SarvamClientOptions {
  apiKey?: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  sleepImpl?: (ms: number, signal?: AbortSignal) => Promise<void>;
  nowImpl?: () => number;
  initialPollDelayMs?: number;
  maxPollDelayMs?: number;
  maxPollTimeMs?: number;
  requestTimeoutMs?: number;
  signal?: AbortSignal;
}

export interface ExtractWithSarvamParams {
  file: File;
  docType: DocumentType;
  language?: string;
  options?: SarvamClientOptions;
}

function defaultSleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new SarvamApiError({
        message: "Document extraction was cancelled.",
        code: "aborted",
        httpStatus: 499,
        retryable: false,
      }));
      return;
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    const onAbort = () => {
      clearTimeout(timer);
      reject(new SarvamApiError({
        message: "Document extraction was cancelled.",
        code: "aborted",
        httpStatus: 499,
        retryable: false,
      }));
    };

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function parseRetryAfterMs(headerValue: string | null): number | null {
  if (!headerValue) {
    return null;
  }

  const seconds = Number(headerValue.trim());
  if (Number.isFinite(seconds) && seconds > 0) {
    return Math.min(seconds * 1_000, 10_000);
  }

  return null;
}

function extractSafeErrorCode(body: unknown): string | undefined {
  if (!body || typeof body !== "object") {
    return undefined;
  }

  const record = body as Record<string, unknown>;
  if (record.error && typeof record.error === "object") {
    const errObj = record.error as Record<string, unknown>;
    if (typeof errObj.code === "string") {
      return errObj.code;
    }
  }

  if (typeof record.code === "string") {
    return record.code;
  }

  return undefined;
}

function mapHttpError(status: number, body: unknown): SarvamApiError {
  const upstreamCode = extractSafeErrorCode(body);

  if (status === 400) {
    return new SarvamApiError({
      message: "Sarvam Document AI rejected the extraction request.",
      code: upstreamCode ?? "invalid_request_error",
      httpStatus: 400,
      retryable: false,
      details: "Verify the uploaded document format and try again.",
    });
  }

  if (status === 401 || status === 403) {
    return new SarvamApiError({
      message: "Sarvam API authentication failed.",
      code: upstreamCode ?? "invalid_api_key_error",
      httpStatus: 502,
      retryable: false,
      details: "Check server-side SARVAM_API_KEY configuration.",
    });
  }

  if (status === 402) {
    return new SarvamApiError({
      message: "Sarvam API quota or credits are exhausted.",
      code: upstreamCode ?? "insufficient_quota_error",
      httpStatus: 402,
      retryable: false,
      details: "Add credits in your Sarvam billing dashboard before retrying.",
    });
  }

  if (status === 404) {
    return new SarvamApiError({
      message: "Sarvam extraction job could not be found.",
      code: upstreamCode ?? "not_found_error",
      httpStatus: 502,
      retryable: false,
    });
  }

  if (status === 409) {
    return new SarvamApiError({
      message: "Extraction results are not ready yet.",
      code: upstreamCode ?? "job_not_ready",
      httpStatus: 409,
      retryable: true,
    });
  }

  if (status === 422) {
    return new SarvamApiError({
      message: "The document could not be processed or appears unreadable.",
      code: upstreamCode ?? "unprocessable_entity_error",
      httpStatus: 422,
      retryable: false,
      details: "Try uploading a clearer image or PDF of the document.",
    });
  }

  if (status === 429) {
    return new SarvamApiError({
      message: "Sarvam Document AI is temporarily rate-limited.",
      code: upstreamCode ?? "rate_limit_exceeded_error",
      httpStatus: 429,
      retryable: true,
      details: "Wait a moment and retry extraction.",
    });
  }

  if (status === 503) {
    return new SarvamApiError({
      message: "Sarvam Document AI is temporarily unavailable.",
      code: upstreamCode ?? "service_unavailable",
      httpStatus: 503,
      retryable: true,
      details: "Please retry in a few seconds.",
    });
  }

  return new SarvamApiError({
    message: "Sarvam Document AI encountered an unexpected error.",
    code: upstreamCode ?? "upstream_error",
    httpStatus: status >= 500 ? 502 : status,
    retryable: status >= 500,
    details: "Please try again shortly.",
  });
}

async function readJsonSafely(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function fetchWithTimeout(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number,
  outerSignal?: AbortSignal,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const onOuterAbort = () => controller.abort();
  outerSignal?.addEventListener("abort", onOuterAbort, { once: true });

  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (outerSignal?.aborted) {
      throw new SarvamApiError({
        message: "Document extraction was cancelled.",
        code: "aborted",
        httpStatus: 499,
        retryable: false,
      });
    }

    if (error instanceof Error && error.name === "AbortError") {
      throw new SarvamApiError({
        message: "Sarvam Document AI request timed out.",
        code: "request_timeout",
        httpStatus: 504,
        retryable: true,
        details: "Please retry extraction.",
      });
    }

    throw new SarvamApiError({
      message: "Unable to reach Sarvam Document AI.",
      code: "network_error",
      httpStatus: 503,
      retryable: true,
      details: "Check server network connectivity and try again.",
    });
  } finally {
    clearTimeout(timer);
    outerSignal?.removeEventListener("abort", onOuterAbort);
  }
}

/**
 * Runs the verified Sarvam Document AI asynchronous Extract workflow:
 * 1. POST /doc-ai/v1/job/extract (multipart/form-data with file + schema)
 * 2. Poll GET /doc-ai/v1/job/{job_id}/status until terminal state
 * 3. GET /doc-ai/v1/job/{job_id}/results for structured result + annotations
 */
export async function extractDocumentWithSarvam({
  file,
  docType,
  language = DEFAULT_EXTRACTION_LANGUAGE,
  options = {},
}: ExtractWithSarvamParams): Promise<SarvamExtractResultsResponse> {
  const apiKey = options.apiKey ?? process.env.SARVAM_API_KEY;
  if (!apiKey || apiKey === "your_sarvam_api_key") {
    throw new SarvamApiError({
      message: "Sarvam API key is not configured on the server.",
      code: "missing_api_key",
      httpStatus: 500,
      retryable: false,
      details: "Set SARVAM_API_KEY in .env.local (never expose it to the browser).",
    });
  }

  const baseUrl = (options.baseUrl ?? SARVAM_API_BASE_URL).replace(/\/+$/, "");
  const fetchImpl = options.fetchImpl ?? fetch;
  const sleepImpl = options.sleepImpl ?? defaultSleep;
  const nowImpl = options.nowImpl ?? Date.now;
  const initialPollDelayMs =
    options.initialPollDelayMs ?? DEFAULT_INITIAL_POLL_DELAY_MS;
  const maxPollDelayMs = options.maxPollDelayMs ?? DEFAULT_MAX_POLL_DELAY_MS;
  const maxPollTimeMs = options.maxPollTimeMs ?? DEFAULT_MAX_POLL_TIME_MS;
  const requestTimeoutMs =
    options.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;

  const authHeaders: Record<string, string> = {
    "api-subscription-key": apiKey,
  };

  // Step 1: Submit extraction job via multipart/form-data
  const formData = new FormData();
  formData.append("file", file, file.name);
  formData.append("schema", JSON.stringify(DOCUMENT_EXTRACTION_SCHEMAS[docType]));
  formData.append("instructions", DOCUMENT_EXTRACTION_INSTRUCTIONS[docType]);
  formData.append("language", language);
  formData.append("mode", "basic");
  formData.append("output_format", "json");

  const submitUrl = `${baseUrl}${SARVAM_DOC_AI_EXTRACT_PATH}`;
  const submitResponse = await fetchWithTimeout(
    fetchImpl,
    submitUrl,
    {
      method: "POST",
      headers: authHeaders,
      body: formData,
    },
    requestTimeoutMs,
    options.signal,
  );

  const submitBody = await readJsonSafely(submitResponse);
  if (!submitResponse.ok) {
    const mapped = mapHttpError(submitResponse.status, submitBody);
    safeLogEvent("warn", "sarvam_submit_failed", {
      docType,
      httpStatus: submitResponse.status,
      errorCode: mapped.code,
    });
    throw mapped;
  }

  const submitData = submitBody as Partial<SarvamJobSubmitResponse> | null;
  if (!submitData?.job_id || typeof submitData.job_id !== "string") {
    throw new SarvamApiError({
      message: "Sarvam Document AI returned an unexpected job response.",
      code: "invalid_job_response",
      httpStatus: 502,
      retryable: false,
    });
  }

  const jobId = submitData.job_id;
  safeLogEvent("info", "sarvam_job_submitted", {
    docType,
    jobId,
    sarvamStatus: submitData.status,
  });

  // Step 2: Poll job status until a terminal state is reached
  const deadline = nowImpl() + maxPollTimeMs;
  let pollDelay = initialPollDelayMs;
  let latestStatus: SarvamJobStatus = submitData.status ?? "pending";

  const statusUrl = `${baseUrl}/doc-ai/v1/job/${encodeURIComponent(jobId)}/status`;

  while (
    latestStatus === "pending" ||
    latestStatus === "accepted" ||
    latestStatus === "running"
  ) {
    const remainingMs = deadline - nowImpl();
    if (remainingMs <= 0) {
      safeLogEvent("warn", "sarvam_poll_timeout", {
        docType,
        jobId,
        sarvamStatus: latestStatus,
      });
      throw new SarvamApiError({
        message: "Document extraction timed out while waiting for Sarvam AI.",
        code: "poll_timeout",
        httpStatus: 504,
        retryable: true,
        details: "Please retry extraction with a clearer or smaller document.",
      });
    }

    await sleepImpl(Math.min(pollDelay, remainingMs), options.signal);
    pollDelay = Math.min(
      Math.round(pollDelay * DEFAULT_POLL_BACKOFF_FACTOR),
      maxPollDelayMs,
    );

    const statusResponse = await fetchWithTimeout(
      fetchImpl,
      statusUrl,
      {
        method: "GET",
        headers: authHeaders,
      },
      Math.min(requestTimeoutMs, Math.max(deadline - nowImpl(), 1_000)),
      options.signal,
    );

    if (statusResponse.status === 429) {
      const retryAfter = parseRetryAfterMs(
        statusResponse.headers.get("retry-after"),
      );
      if (retryAfter !== null) {
        pollDelay = Math.max(pollDelay, retryAfter);
      }
      if (nowImpl() + pollDelay < deadline) {
        continue;
      }
    }

    const statusBody = await readJsonSafely(statusResponse);
    if (!statusResponse.ok) {
      const mapped = mapHttpError(statusResponse.status, statusBody);
      safeLogEvent("warn", "sarvam_status_failed", {
        docType,
        jobId,
        httpStatus: statusResponse.status,
        errorCode: mapped.code,
      });
      throw mapped;
    }

    const parsedStatus = statusBody as Partial<SarvamJobStatusResponse> | null;
    if (!parsedStatus?.status || typeof parsedStatus.status !== "string") {
      throw new SarvamApiError({
        message: "Sarvam Document AI returned an invalid job status.",
        code: "invalid_status_response",
        httpStatus: 502,
        retryable: false,
      });
    }

    latestStatus = parsedStatus.status.toLowerCase() as SarvamJobStatus;
  }

  if (latestStatus === "rejected") {
    safeLogEvent("warn", "sarvam_job_rejected", {
      docType,
      jobId,
      sarvamStatus: latestStatus,
    });
    throw new SarvamApiError({
      message: "Sarvam Document AI rejected this document.",
      code: "job_rejected",
      httpStatus: 422,
      retryable: false,
      details: "Check that the document is valid, unlocked, and readable.",
    });
  }

  if (latestStatus === "failed" || latestStatus === "cancelled") {
    safeLogEvent("warn", "sarvam_job_failed", {
      docType,
      jobId,
      sarvamStatus: latestStatus,
    });
    throw new SarvamApiError({
      message: "Document extraction failed on Sarvam Document AI.",
      code: `job_${latestStatus}`,
      httpStatus: 422,
      retryable: true,
      details: "The document may be blurry or unreadable. Try uploading a clearer copy.",
    });
  }

  // Step 3: Fetch structured extraction results
  const resultsUrl = `${baseUrl}/doc-ai/v1/job/${encodeURIComponent(jobId)}/results`;
  const resultsResponse = await fetchWithTimeout(
    fetchImpl,
    resultsUrl,
    {
      method: "GET",
      headers: authHeaders,
    },
    requestTimeoutMs,
    options.signal,
  );

  const resultsBody = await readJsonSafely(resultsResponse);
  if (!resultsResponse.ok) {
    const mapped = mapHttpError(resultsResponse.status, resultsBody);
    safeLogEvent("warn", "sarvam_results_failed", {
      docType,
      jobId,
      httpStatus: resultsResponse.status,
      errorCode: mapped.code,
    });
    throw mapped;
  }

  const parsedResults = resultsBody as SarvamExtractResultsResponse | null;
  if (!parsedResults || typeof parsedResults !== "object") {
    throw new SarvamApiError({
      message: "Sarvam Document AI returned empty extraction results.",
      code: "invalid_results_response",
      httpStatus: 502,
      retryable: false,
    });
  }

  safeLogEvent("info", "sarvam_job_completed", {
    docType,
    jobId,
    sarvamStatus: parsedResults.status ?? latestStatus,
  });

  return {
    ...parsedResults,
    job_id: parsedResults.job_id ?? jobId,
    status: parsedResults.status ?? latestStatus,
  };
}
