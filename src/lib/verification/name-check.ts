import type {
  DocumentType,
  ExtractedDocument,
  VerificationFlag,
} from "@/types";
import { compareNames, normalizeName } from "./normalize";

const DOCUMENT_ORDER: DocumentType[] = ["aadhaar", "pan", "bank", "uan"];

const DOCUMENT_LABELS: Record<DocumentType, string> = {
  aadhaar: "Aadhaar",
  pan: "PAN",
  bank: "Bank",
  uan: "UAN",
};

interface NameEntry {
  key: string;
  label: string;
  type: DocumentType;
  original: string | null;
  normalized: string | null;
  isIncomplete: boolean;
}

function getSortedNameDocuments(docs: ExtractedDocument[]): ExtractedDocument[] {
  const allowed = new Set<DocumentType>(DOCUMENT_ORDER);

  return docs
    .filter((doc) => allowed.has(doc.type))
    .sort(
      (a, b) => DOCUMENT_ORDER.indexOf(a.type) - DOCUMENT_ORDER.indexOf(b.type),
    );
}

function buildNameEntries(docs: ExtractedDocument[]): {
  entries: NameEntry[];
  values: Record<string, string | null>;
  hasDuplicates: boolean;
} {
  const counts = new Map<DocumentType, number>();
  const values: Record<string, string | null> = {};
  const entries: NameEntry[] = [];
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
    const original = doc.name ?? null;
    const normalized = normalizeName(original);
    const isIncomplete =
      doc.extractionStatus === "partial" ||
      doc.extractionStatus === "failed" ||
      normalized === null;

    values[key] = original;
    entries.push({
      key,
      label,
      type: doc.type,
      original,
      normalized,
      isIncomplete,
    });
  }

  return { entries, values, hasDuplicates };
}

function uniqueLabels(entries: NameEntry[]): string[] {
  return Array.from(new Set(entries.map((entry) => entry.label)));
}

/**
 * Deterministic Check #1: Compares the person's name across Aadhaar, PAN, Bank, and UAN.
 * Preserves original extracted values in `values` and leaves `explanation`/`fix` as null
 * for Module C to populate later.
 */
export function checkName(docs: ExtractedDocument[]): VerificationFlag {
  const relevantDocs = getSortedNameDocuments(docs);
  const { entries, values, hasDuplicates } = buildNameEntries(relevantDocs);

  const usableEntries = entries.filter((entry) => entry.normalized !== null);
  const incompleteEntries = entries.filter((entry) => entry.isIncomplete);

  if (usableEntries.length < 2) {
    return {
      check: "name",
      level: "amber",
      values,
      evidence: uniqueLabels(entries),
      explanation: null,
      fix: null,
    };
  }

  const mismatchEntries: NameEntry[] = [];
  const ambiguousEntries: NameEntry[] = [];

  for (let i = 0; i < usableEntries.length; i += 1) {
    for (let j = i + 1; j < usableEntries.length; j += 1) {
      const first = usableEntries[i];
      const second = usableEntries[j];
      const comparison = compareNames(first.original, second.original);

      if (comparison.status === "mismatch") {
        mismatchEntries.push(first, second);
      } else if (comparison.status === "ambiguous") {
        ambiguousEntries.push(first, second);
      }
    }
  }

  // Clear mismatch takes highest priority (red)
  if (mismatchEntries.length > 0) {
    return {
      check: "name",
      level: "red",
      values,
      evidence: uniqueLabels(mismatchEntries),
      explanation: null,
      fix: null,
    };
  }

  // Ambiguous abbreviations/initials, missing/incomplete extraction, or duplicates -> amber
  if (
    ambiguousEntries.length > 0 ||
    incompleteEntries.length > 0 ||
    hasDuplicates
  ) {
    const amberEvidence = uniqueLabels([
      ...ambiguousEntries,
      ...incompleteEntries,
    ]);

    return {
      check: "name",
      level: "amber",
      values,
      evidence:
        amberEvidence.length > 0 ? amberEvidence : uniqueLabels(entries),
      explanation: null,
      fix: null,
    };
  }

  return {
    check: "name",
    level: "green",
    values,
    evidence: uniqueLabels(usableEntries),
    explanation: null,
    fix: null,
  };
}
