import type {
  DocumentType,
  ExtractedDocument,
  VerificationFlag,
} from "@/types";
import { isValidIsoDate, normalizeDate } from "./normalize";

const DOB_DOCUMENT_ORDER: DocumentType[] = ["aadhaar", "pan", "uan"];

const DOCUMENT_LABELS: Record<DocumentType, string> = {
  aadhaar: "Aadhaar",
  pan: "PAN",
  bank: "Bank",
  uan: "UAN",
};

interface DobEntry {
  key: string;
  label: string;
  original: string | null;
  normalized: string | null;
  isInvalidFormat: boolean;
  isIncomplete: boolean;
}

function getSortedDobDocuments(docs: ExtractedDocument[]): ExtractedDocument[] {
  const allowed = new Set<DocumentType>(DOB_DOCUMENT_ORDER);

  return docs
    .filter((doc) => allowed.has(doc.type))
    .sort(
      (a, b) =>
        DOB_DOCUMENT_ORDER.indexOf(a.type) - DOB_DOCUMENT_ORDER.indexOf(b.type),
    );
}

function buildDobEntries(docs: ExtractedDocument[]): {
  entries: DobEntry[];
  values: Record<string, string | null>;
  hasDuplicates: boolean;
} {
  const counts = new Map<DocumentType, number>();
  const values: Record<string, string | null> = {};
  const entries: DobEntry[] = [];
  let hasDuplicates = false;

  for (const doc of docs) {
    const nextCount = (counts.get(doc.type) ?? 0) + 1;
    counts.set(doc.type, nextCount);

    if (nextCount > 1) {
      hasDuplicates = true;
    }

    const key = nextCount === 1 ? doc.type : `${doc.type}_${nextCount}`;
    const baseLabel = DOCUMENT_LABELS[doc.type];
    const label = nextCount === 1 ? baseLabel : `${baseLabel} #${nextCount}`;
    const original = doc.dob ?? null;
    const hasRawText = typeof original === "string" && original.trim().length > 0;
    const isValid = hasRawText && isValidIsoDate(original);
    const normalized = isValid ? normalizeDate(original) : null;
    const isInvalidFormat = hasRawText && !isValid;
    const isIncomplete =
      doc.extractionStatus === "partial" ||
      doc.extractionStatus === "failed" ||
      normalized === null;

    values[key] = original;
    entries.push({
      key,
      label,
      original,
      normalized,
      isInvalidFormat,
      isIncomplete,
    });
  }

  return { entries, values, hasDuplicates };
}

function uniqueLabels(entries: DobEntry[]): string[] {
  return Array.from(new Set(entries.map((entry) => entry.label)));
}

/**
 * Deterministic Check #2: Compares Date of Birth across Aadhaar, PAN, and UAN.
 * Bank documents are intentionally excluded. Original extracted DOB values are
 * preserved in `values`, and `explanation`/`fix` are left as null for Module C.
 */
export function checkDob(docs: ExtractedDocument[]): VerificationFlag {
  const relevantDocs = getSortedDobDocuments(docs);
  const { entries, values, hasDuplicates } = buildDobEntries(relevantDocs);

  const validEntries = entries.filter((entry) => entry.normalized !== null);
  const issueEntries = entries.filter(
    (entry) => entry.isIncomplete || entry.isInvalidFormat,
  );

  if (validEntries.length < 2) {
    return {
      check: "dob",
      level: "amber",
      values,
      evidence: uniqueLabels(entries),
      explanation: null,
      fix: null,
    };
  }

  const mismatchEntries: DobEntry[] = [];

  for (let i = 0; i < validEntries.length; i += 1) {
    for (let j = i + 1; j < validEntries.length; j += 1) {
      const first = validEntries[i];
      const second = validEntries[j];

      if (first.normalized !== second.normalized) {
        mismatchEntries.push(first, second);
      }
    }
  }

  // Two or more valid DOBs differ -> red (highest priority)
  if (mismatchEntries.length > 0) {
    return {
      check: "dob",
      level: "red",
      values,
      evidence: uniqueLabels(mismatchEntries),
      explanation: null,
      fix: null,
    };
  }

  // Missing DOB, invalid format, incomplete extraction, or duplicates -> amber
  if (issueEntries.length > 0 || hasDuplicates) {
    return {
      check: "dob",
      level: "amber",
      values,
      evidence:
        issueEntries.length > 0
          ? uniqueLabels(issueEntries)
          : uniqueLabels(entries),
      explanation: null,
      fix: null,
    };
  }

  return {
    check: "dob",
    level: "green",
    values,
    evidence: uniqueLabels(validEntries),
    explanation: null,
    fix: null,
  };
}
