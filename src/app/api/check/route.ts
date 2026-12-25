import type {
  DocumentType,
  ExtractedDocument,
  ExtractionStatus,
} from "@/types";
import { jsonError, jsonSuccess } from "@/lib/utils/response";
import { verifyDocuments } from "@/lib/verification/verification-engine";

const VALID_DOCUMENT_TYPES = new Set<DocumentType>([
  "aadhaar",
  "pan",
  "bank",
  "uan",
]);

const VALID_EXTRACTION_STATUSES = new Set<ExtractionStatus>([
  "success",
  "partial",
  "failed",
]);

const NULLABLE_STRING_FIELDS = [
  "name",
  "fatherName",
  "dob",
  "account",
  "ifsc",
  "doj",
  "doe",
] as const;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isValidConfidence(value: unknown): value is number | null | undefined {
  return (
    value === undefined ||
    value === null ||
    (typeof value === "number" && Number.isFinite(value))
  );
}

function validateDocument(
  item: unknown,
  index: number,
): { doc: ExtractedDocument } | { error: string } {
  if (!isPlainObject(item)) {
    return { error: `Document at index ${index} must be an object.` };
  }

  if (
    typeof item.type !== "string" ||
    !VALID_DOCUMENT_TYPES.has(item.type as DocumentType)
  ) {
    return {
      error: `Document at index ${index} must have a valid type (aadhaar, pan, bank, or uan).`,
    };
  }

  if (
    typeof item.extractionStatus !== "string" ||
    !VALID_EXTRACTION_STATUSES.has(item.extractionStatus as ExtractionStatus)
  ) {
    return {
      error: `Document at index ${index} must have a valid extractionStatus (success, partial, or failed).`,
    };
  }

  for (const field of NULLABLE_STRING_FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(item, field)) {
      return {
        error: `Document at index ${index} is missing required field "${field}".`,
      };
    }

    if (!isNullableString(item[field])) {
      return {
        error: `Document at index ${index} field "${field}" must be a string or null.`,
      };
    }
  }

  if (!isValidConfidence(item.confidence)) {
    return {
      error: `Document at index ${index} field "confidence" must be a finite number, null, or omitted.`,
    };
  }

  const doc: ExtractedDocument = {
    type: item.type as DocumentType,
    name: item.name as string | null,
    fatherName: item.fatherName as string | null,
    dob: item.dob as string | null,
    account: item.account as string | null,
    ifsc: item.ifsc as string | null,
    doj: item.doj as string | null,
    doe: item.doe as string | null,
    extractionStatus: item.extractionStatus as ExtractionStatus,
  };

  if (item.confidence !== undefined) {
    doc.confidence = item.confidence;
  }

  return { doc };
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  if (!isPlainObject(body)) {
    return jsonError("Request body must be a JSON object.", 400);
  }

  if (!Object.prototype.hasOwnProperty.call(body, "docs")) {
    return jsonError('Request body must include a "docs" array.', 400);
  }

  if (!Array.isArray(body.docs)) {
    return jsonError('"docs" must be an array.', 400);
  }

  if (body.docs.length === 0) {
    return jsonError('"docs" array must not be empty.', 400);
  }

  const validatedDocs: ExtractedDocument[] = [];

  for (let i = 0; i < body.docs.length; i += 1) {
    const result = validateDocument(body.docs[i], i);
    if ("error" in result) {
      return jsonError(result.error, 400);
    }
    validatedDocs.push(result.doc);
  }

  try {
    const verificationResult = verifyDocuments(validatedDocs);
    return jsonSuccess(verificationResult, 200);
  } catch {
    return jsonError("Failed to verify documents.", 500);
  }
}
