import type { ExtractedDocument, VerificationFlag } from "@/types";
import { isValidIsoDate, normalizeDate } from "./normalize";

interface ExitDateEntry {
  label: string;
  originalDoj: string | null;
  originalDoe: string | null;
  normalizedDoj: string | null;
  normalizedDoe: string | null;
  isMissingDoe: boolean;
  hasInvalidDoe: boolean;
  isMissingOrInvalidDoj: boolean;
  isIncomplete: boolean;
  isExitBeforeJoining: boolean;
}

function buildExitDateEntries(docs: ExtractedDocument[]): {
  entries: ExitDateEntry[];
  values: Record<string, string | null>;
  hasDuplicates: boolean;
} {
  const uanDocs = docs.filter((doc) => doc.type === "uan");
  const values: Record<string, string | null> = {};
  const entries: ExitDateEntry[] = [];
  const hasDuplicates = uanDocs.length > 1;

  for (let i = 0; i < uanDocs.length; i += 1) {
    const doc = uanDocs[i];
    const prefix = i === 0 ? "uan" : `uan_${i + 1}`;
    const label = i === 0 ? "UAN" : `UAN #${i + 1}`;

    const originalDoj = doc.doj ?? null;
    const originalDoe = doc.doe ?? null;

    const hasRawDoe =
      typeof originalDoe === "string" && originalDoe.trim().length > 0;
    const isMissingDoe = !hasRawDoe;
    const hasValidDoe = hasRawDoe && isValidIsoDate(originalDoe);
    const normalizedDoe = hasValidDoe ? normalizeDate(originalDoe) : null;
    const hasInvalidDoe = hasRawDoe && !hasValidDoe;

    const hasRawDoj =
      typeof originalDoj === "string" && originalDoj.trim().length > 0;
    const normalizedDoj =
      hasRawDoj && isValidIsoDate(originalDoj)
        ? normalizeDate(originalDoj)
        : null;

    const isMissingOrInvalidDoj = normalizedDoj === null;

    const isIncomplete =
      doc.extractionStatus === "partial" ||
      doc.extractionStatus === "failed" ||
      normalizedDoe === null;

    // Strict YYYY-MM-DD strings can be compared safely lexicographically
    const isExitBeforeJoining =
      normalizedDoj !== null &&
      normalizedDoe !== null &&
      normalizedDoe < normalizedDoj;

    values[`${prefix}_doj`] = originalDoj;
    values[`${prefix}_doe`] = originalDoe;

    entries.push({
      label,
      originalDoj,
      originalDoe,
      normalizedDoj,
      normalizedDoe,
      isMissingDoe,
      hasInvalidDoe,
      isMissingOrInvalidDoj,
      isIncomplete,
      isExitBeforeJoining,
    });
  }

  return { entries, values, hasDuplicates };
}

function uniqueLabels(entries: ExitDateEntry[]): string[] {
  return Array.from(new Set(entries.map((entry) => entry.label)));
}

/**
 * Deterministic Check #4: Checks the UAN Date of Exit (`doe`) field.
 * Only inspects UAN documents, preserves original date strings in `values`,
 * and leaves `explanation`/`fix` as null for Module C.
 */
export function checkExitDate(docs: ExtractedDocument[]): VerificationFlag {
  const { entries, values, hasDuplicates } = buildExitDateEntries(docs);

  if (entries.length === 0) {
    return {
      check: "exitDate",
      level: "amber",
      values: {
        uan_doj: null,
        uan_doe: null,
      },
      evidence: [],
      explanation: null,
      fix: null,
    };
  }

  const invalidOrderEntries = entries.filter(
    (entry) => entry.isExitBeforeJoining,
  );
  if (invalidOrderEntries.length > 0) {
    return {
      check: "exitDate",
      level: "red",
      values,
      evidence: uniqueLabels(invalidOrderEntries),
      explanation: null,
      fix: null,
    };
  }

  const issueEntries = entries.filter(
    (entry) =>
      entry.isMissingDoe ||
      entry.hasInvalidDoe ||
      entry.isMissingOrInvalidDoj ||
      entry.isIncomplete,
  );
  if (hasDuplicates || issueEntries.length > 0) {
    return {
      check: "exitDate",
      level: "amber",
      values,
      evidence:
        issueEntries.length > 0 && !hasDuplicates
          ? uniqueLabels(issueEntries)
          : uniqueLabels(entries),
      explanation: null,
      fix: null,
    };
  }

  return {
    check: "exitDate",
    level: "green",
    values,
    evidence: uniqueLabels(entries),
    explanation: null,
    fix: null,
  };
}
