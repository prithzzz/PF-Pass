import { describe, expect, it, vi } from "vitest";
import {
  extractDocumentWithSarvam,
  SarvamApiError,
} from "@/lib/extraction/sarvam-document";

function makeSyntheticFile(): File {
  const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return new File([pngBytes], "synthetic-pan.png", { type: "image/png" });
}

function jsonResponse(body: unknown, status = 200, headers?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

describe("extractDocumentWithSarvam", () => {
  it("fails immediately when SARVAM_API_KEY is missing or placeholder", async () => {
    await expect(
      extractDocumentWithSarvam({
        file: makeSyntheticFile(),
        docType: "pan",
        options: { apiKey: "" },
      }),
    ).rejects.toMatchObject({
      code: "missing_api_key",
      httpStatus: 500,
    });

    await expect(
      extractDocumentWithSarvam({
        file: makeSyntheticFile(),
        docType: "pan",
        options: { apiKey: "your_sarvam_api_key" },
      }),
    ).rejects.toBeInstanceOf(SarvamApiError);
  });

  it("submits multipart extract job, polls status, and returns results", async () => {
    const mockFetch = vi
      .fn<typeof fetch>()
      // 1. submit
      .mockResolvedValueOnce(
        jsonResponse({ job_id: "job-123", status: "pending" }, 201),
      )
      // 2. status running
      .mockResolvedValueOnce(
        jsonResponse({ job_id: "job-123", status: "running" }, 200),
      )
      // 3. status completed
      .mockResolvedValueOnce(
        jsonResponse({ job_id: "job-123", status: "completed" }, 200),
      )
      // 4. results
      .mockResolvedValueOnce(
        jsonResponse(
          {
            job_id: "job-123",
            type: "extract",
            status: "completed",
            result: {
              name: "Rahul Kumar",
              father_name: "Ramesh Kumar",
              dob: "1998-05-12",
            },
            annotations: {
              name: { confidence: 0.97 },
              father_name: { confidence: 0.95 },
              dob: { confidence: 0.99 },
            },
          },
          200,
        ),
      );

    const sleep = vi.fn().mockResolvedValue(undefined);
    const result = await extractDocumentWithSarvam({
      file: makeSyntheticFile(),
      docType: "aadhaar",
      language: "hi-IN",
      options: {
        apiKey: "test-key",
        fetchImpl: mockFetch,
        sleepImpl: sleep,
        initialPollDelayMs: 10,
        maxPollTimeMs: 5_000,
      },
    });

    expect(mockFetch).toHaveBeenCalledTimes(4);

    // Verify submit endpoint, header, and multipart fields
    const [submitUrl, submitInit] = mockFetch.mock.calls[0];
    expect(submitUrl).toBe("https://api.sarvam.ai/doc-ai/v1/job/extract");
    expect((submitInit?.headers as Record<string, string>)["api-subscription-key"]).toBe(
      "test-key",
    );

    const sentForm = submitInit?.body as FormData;
    expect(sentForm.get("language")).toBe("hi-IN");
    expect(sentForm.get("output_format")).toBe("json");
    expect(sentForm.get("mode")).toBe("basic");
    const sentSchema = JSON.parse(String(sentForm.get("schema"))) as {
      properties: Record<string, unknown>;
    };
    expect(Object.keys(sentSchema.properties)).toEqual(["name", "father_name", "dob"]);

    // Verify status & results URLs
    expect(mockFetch.mock.calls[1][0]).toBe(
      "https://api.sarvam.ai/doc-ai/v1/job/job-123/status",
    );
    expect(mockFetch.mock.calls[3][0]).toBe(
      "https://api.sarvam.ai/doc-ai/v1/job/job-123/results",
    );

    expect(result.status).toBe("completed");
    expect(result.result?.name).toBe("Rahul Kumar");
  });

  it("maps HTTP 401/403, 402, 422, 429, and 503 safely without leaking secrets", async () => {
    const cases: Array<{ upstream: number; expectedStatus: number; expectedCode: string }> = [
      { upstream: 401, expectedStatus: 502, expectedCode: "invalid_api_key_error" },
      { upstream: 402, expectedStatus: 402, expectedCode: "insufficient_quota_error" },
      { upstream: 422, expectedStatus: 422, expectedCode: "unprocessable_entity_error" },
      { upstream: 429, expectedStatus: 429, expectedCode: "rate_limit_exceeded_error" },
      { upstream: 503, expectedStatus: 503, expectedCode: "service_unavailable" },
    ];

    for (const tc of cases) {
      const mockFetch = vi.fn<typeof fetch>().mockResolvedValueOnce(
        jsonResponse({ error: { message: "secret upstream trace" } }, tc.upstream),
      );

      await expect(
        extractDocumentWithSarvam({
          file: makeSyntheticFile(),
          docType: "pan",
          options: { apiKey: "super-secret-key", fetchImpl: mockFetch },
        }),
      ).rejects.toSatisfy((err: unknown) => {
        if (!(err instanceof SarvamApiError)) return false;
        expect(err.httpStatus).toBe(tc.expectedStatus);
        expect(err.code).toBe(tc.expectedCode);
        expect(err.message).not.toContain("super-secret-key");
        expect(err.message).not.toContain("secret upstream trace");
        return true;
      });
    }
  });

  it("throws 422 when a Sarvam job terminates with rejected or failed", async () => {
    const rejectedFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ job_id: "job-rej", status: "pending" }, 201))
      .mockResolvedValueOnce(jsonResponse({ job_id: "job-rej", status: "rejected" }, 200));

    await expect(
      extractDocumentWithSarvam({
        file: makeSyntheticFile(),
        docType: "bank",
        options: {
          apiKey: "test-key",
          fetchImpl: rejectedFetch,
          sleepImpl: vi.fn().mockResolvedValue(undefined),
        },
      }),
    ).rejects.toMatchObject({ httpStatus: 422, code: "job_rejected" });

    const failedFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ job_id: "job-fail", status: "pending" }, 201))
      .mockResolvedValueOnce(jsonResponse({ job_id: "job-fail", status: "failed" }, 200));

    await expect(
      extractDocumentWithSarvam({
        file: makeSyntheticFile(),
        docType: "bank",
        options: {
          apiKey: "test-key",
          fetchImpl: failedFetch,
          sleepImpl: vi.fn().mockResolvedValue(undefined),
        },
      }),
    ).rejects.toMatchObject({ httpStatus: 422, code: "job_failed" });
  });

  it("throws 504 poll_timeout when job stays running past maxPollTimeMs", async () => {
    let now = 0;
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ job_id: "job-slow", status: "pending" }, 201))
      .mockImplementation(async () =>
        jsonResponse({ job_id: "job-slow", status: "running" }, 200),
      );

    await expect(
      extractDocumentWithSarvam({
        file: makeSyntheticFile(),
        docType: "uan",
        options: {
          apiKey: "test-key",
          fetchImpl: mockFetch,
          nowImpl: () => now,
          sleepImpl: async (ms) => {
            now += ms;
          },
          initialPollDelayMs: 1_000,
          maxPollTimeMs: 1_500,
        },
      }),
    ).rejects.toMatchObject({ httpStatus: 504, code: "poll_timeout" });
  });

  it("maps network failures to 503 retryable SarvamApiError", async () => {
    const mockFetch = vi.fn<typeof fetch>().mockRejectedValueOnce(new TypeError("fetch failed"));

    await expect(
      extractDocumentWithSarvam({
        file: makeSyntheticFile(),
        docType: "pan",
        options: { apiKey: "test-key", fetchImpl: mockFetch },
      }),
    ).rejects.toMatchObject({
      httpStatus: 503,
      code: "network_error",
      retryable: true,
    });
  });
});
