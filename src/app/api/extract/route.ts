import type { ExtractionResponse } from "@/types";
import { safeLogEvent } from "@/lib/extraction/extraction-utils";
import { normalizeSarvamResult } from "@/lib/extraction/normalize-data";
import {
  extractDocumentWithSarvam,
  SarvamApiError,
} from "@/lib/extraction/sarvam-document";
import { validateExtractionFormData } from "@/lib/extraction/validate-document";
import { jsonError, jsonSuccess } from "@/lib/utils/response";

/**
 * Allow enough execution time on serverless platforms for Sarvam Document AI
 * async job submission, polling, and result retrieval.
 */
export const maxDuration = 60;

/**
 * POST /api/extract
 *
 * Accepts multipart/form-data with ONE document per request:
 * - file: PDF, PNG, JPG/JPEG, TIFF, or DOCX (max 10 MB)
 * - type: "aadhaar" | "pan" | "bank" | "uan"
 * - language (optional): BCP-47 code, defaults to "en-IN"
 *
 * Returns the shared ExtractionResponse shape: { docs: [ExtractedDocument] }.
 * Never logs document contents, account numbers, or API credentials.
 */
export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError(
      "Invalid request body.",
      400,
      "Expected multipart/form-data containing 'file' and 'type'.",
    );
  }

  const validation = await validateExtractionFormData(formData);
  if (!validation.ok) {
    safeLogEvent("warn", "extract_validation_failed", {
      httpStatus: validation.status,
    });
    return jsonError(validation.error, validation.status, validation.details);
  }

  try {
    const sarvamResponse = await extractDocumentWithSarvam({
      file: validation.file,
      docType: validation.type,
      language: validation.language,
      options: {
        signal: request.signal,
      },
    });

    const normalized = normalizeSarvamResult(validation.type, sarvamResponse);
    const payload: ExtractionResponse = {
      docs: [normalized],
    };

    return jsonSuccess(payload, 200);
  } catch (error) {
    if (error instanceof SarvamApiError) {
      safeLogEvent("warn", "extract_sarvam_error", {
        docType: validation.type,
        httpStatus: error.httpStatus,
        errorCode: error.code,
      });
      return jsonError(error.message, error.httpStatus, error.details);
    }

    safeLogEvent("error", "extract_unexpected_error", {
      docType: validation.type,
      httpStatus: 500,
    });
    return jsonError(
      "Unexpected error while extracting document data.",
      500,
      "Please try again shortly.",
    );
  }
}
