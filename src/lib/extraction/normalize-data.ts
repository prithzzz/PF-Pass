import type { DocumentType, ExtractedDocument, ExtractionStatus } from "@/types";
import {
  DOCUMENT_EXPECTED_FIELDS,
  type ExtractableFieldKey,
  normalizeAccountValue,
  normalizeDateValue,
  normalizeIfscValue,
  normalizeTextValue,
} from "./extraction-utils";
import type {
  SarvamExtractResultsResponse,
  SarvamFieldAnnotation,
  SarvamJobStatus,
} from "./sarvam-document";

const SCHEMA_KEY_BY_FIELD: Record<ExtractableFieldKey, string> = {
  name: "name",
  fatherName: "father_name",
  dob: "dob",
  account: "account",
  ifsc: "ifsc",
  doj: "doj",
  doe: "doe",
};

function computeAverageConfidence(
  extracted: Record<ExtractableFieldKey, string | null>,
  expectedFields: readonly ExtractableFieldKey[],
  annotations?: Record<string, SarvamFieldAnnotation> | null,
): number | null {
  if (!annotations || typeof annotations !== "object") {
    return null;
  }

  const scores: number[] = [];

  for (const field of expectedFields) {
    if (extracted[field] === null) {
      continue;
    }

    const schemaKey = SCHEMA_KEY_BY_FIELD[field];
    const score = annotations[schemaKey]?.confidence;
    if (typeof score === "number" && Number.isFinite(score) && score >= 0 && score <= 1) {
      scores.push(score);
    }
  }

  if (scores.length === 0) {
    return null;
  }

  const avg = scores.reduce((sum, value) => sum + value, 0) / scores.length;
  return Math.round(avg * 100) / 100;
}

export function calculateExtractionStatus(
  docType: DocumentType,
  fields: Record<ExtractableFieldKey, string | null>,
  sarvamStatus?: SarvamJobStatus,
): ExtractionStatus {
  if (
    sarvamStatus === "failed" ||
    sarvamStatus === "rejected" ||
    sarvamStatus === "cancelled"
  ) {
    return "failed";
  }

  const expectedFields = DOCUMENT_EXPECTED_FIELDS[docType];
  const presentCount = expectedFields.filter(
    (field) => fields[field] !== null,
  ).length;

  if (presentCount === 0) {
    return "failed";
  }

  if (presentCount === expectedFields.length && sarvamStatus !== "partially_completed") {
    return "success";
  }

  return "partial";
}

/**
 * Returns an empty failed ExtractedDocument matching the shared contract.
 */
export function createFailedDocument(type: DocumentType): ExtractedDocument {
  return {
    type,
    name: null,
    fatherName: null,
    dob: null,
    account: null,
    ifsc: null,
    doj: null,
    doe: null,
    extractionStatus: "failed",
    confidence: null,
  };
}

/**
 * Normalizes a Sarvam Document AI Extract response into the shared
 * ExtractedDocument contract defined in src/types/index.ts.
 *
 * Rules:
 * - Fields not belonging to the document type are always null.
 * - Original casing/spelling is preserved on name and fatherName for evidence.
 * - Dates are normalized strictly to YYYY-MM-DD; ambiguous dates become null.
 * - Bank account number stays unmasked in this transient response for Member 2's
 *   verification engine; UI must mask it and logs must never print it.
 * - Aadhaar number is never extracted or returned.
 */
export function normalizeSarvamResult(
  docType: DocumentType,
  sarvamResponse: Pick<
    SarvamExtractResultsResponse,
    "status" | "result" | "annotations"
  >,
): ExtractedDocument {
  const raw =
    sarvamResponse.result && typeof sarvamResponse.result === "object"
      ? sarvamResponse.result
      : {};

  const expectedSet = new Set<ExtractableFieldKey>(
    DOCUMENT_EXPECTED_FIELDS[docType],
  );

  const fields: Record<ExtractableFieldKey, string | null> = {
    name: expectedSet.has("name") ? normalizeTextValue(raw.name) : null,
    fatherName: expectedSet.has("fatherName")
      ? normalizeTextValue(raw.father_name)
      : null,
    dob: expectedSet.has("dob") ? normalizeDateValue(raw.dob) : null,
    account: expectedSet.has("account")
      ? normalizeAccountValue(raw.account)
      : null,
    ifsc: expectedSet.has("ifsc") ? normalizeIfscValue(raw.ifsc) : null,
    doj: expectedSet.has("doj") ? normalizeDateValue(raw.doj) : null,
    doe: expectedSet.has("doe") ? normalizeDateValue(raw.doe) : null,
  };

  const extractionStatus = calculateExtractionStatus(
    docType,
    fields,
    sarvamResponse.status,
  );

  const confidence = computeAverageConfidence(
    fields,
    DOCUMENT_EXPECTED_FIELDS[docType],
    sarvamResponse.annotations,
  );

  return {
    type: docType,
    name: fields.name,
    fatherName: fields.fatherName,
    dob: fields.dob,
    account: fields.account,
    ifsc: fields.ifsc,
    doj: fields.doj,
    doe: fields.doe,
    extractionStatus,
    confidence,
  };
}
