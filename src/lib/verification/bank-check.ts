import type { ExtractedDocument, VerificationFlag } from "@/types";
import {
  compareBankAccounts,
  compareNames,
  getMaskedBankAccount,
  hasUsableBankAccount,
  isValidIfscFormat,
  normalizeIfsc,
  normalizeName,
} from "./normalize";

interface BankPartyEntry {
  label: string;
  doc: ExtractedDocument;
  hasAccount: boolean;
  normalizedIfsc: string | null;
  hasValidIfsc: boolean;
  hasName: boolean;
  isIncomplete: boolean;
}

function buildPartyEntries(
  docs: ExtractedDocument[],
  prefixBase: "bank" | "uan",
  labelBase: "Bank" | "UAN",
  values: Record<string, string | null>,
): BankPartyEntry[] {
  const entries: BankPartyEntry[] = [];

  for (let i = 0; i < docs.length; i += 1) {
    const doc = docs[i];
    const prefix = i === 0 ? prefixBase : `${prefixBase}_${i + 1}`;
    const label = i === 0 ? labelBase : `${labelBase} #${i + 1}`;

    const hasAccount = hasUsableBankAccount(doc.account);
    const hasValidIfsc = isValidIfscFormat(doc.ifsc);
    const normalizedIfsc = hasValidIfsc ? normalizeIfsc(doc.ifsc) : null;
    const hasName = normalizeName(doc.name) !== null;
    const isIncomplete =
      doc.extractionStatus === "partial" ||
      doc.extractionStatus === "failed";

    values[`${prefix}_account`] = getMaskedBankAccount(doc.account);
    values[`${prefix}_ifsc`] = doc.ifsc ?? null;
    values[`${prefix}_name`] = doc.name ?? null;

    entries.push({
      label,
      doc,
      hasAccount,
      normalizedIfsc,
      hasValidIfsc,
      hasName,
      isIncomplete,
    });
  }

  return entries;
}

function uniqueLabels(labels: string[]): string[] {
  return Array.from(new Set(labels));
}

/**
 * Deterministic Check #5: Compares bank account number, IFSC, and holder name
 * between Bank and UAN documents. Raw account numbers are never exposed in
 * returned values, original IFSC/name strings are preserved, and
 * `explanation`/`fix` are left as null for Module C.
 */
export function checkBank(docs: ExtractedDocument[]): VerificationFlag {
  const bankDocs = docs.filter((doc) => doc.type === "bank");
  const uanDocs = docs.filter((doc) => doc.type === "uan");
  const hasDuplicates = bankDocs.length > 1 || uanDocs.length > 1;

  const values: Record<string, string | null> = {};
  const bankEntries = buildPartyEntries(bankDocs, "bank", "Bank", values);
  const uanEntries = buildPartyEntries(uanDocs, "uan", "UAN", values);

  if (bankEntries.length === 0) {
    values.bank_account = null;
    values.bank_ifsc = null;
    values.bank_name = null;
  }

  if (uanEntries.length === 0) {
    values.uan_account = null;
    values.uan_ifsc = null;
    values.uan_name = null;
  }

  const allEntries = [...bankEntries, ...uanEntries];

  // Missing Bank or UAN document -> amber
  if (bankEntries.length === 0 || uanEntries.length === 0) {
    return {
      check: "bank",
      level: "amber",
      values,
      evidence: uniqueLabels(allEntries.map((entry) => entry.label)),
      explanation: null,
      fix: null,
    };
  }

  const redEvidence: string[] = [];
  const amberEvidence: string[] = [];

  for (const entry of allEntries) {
    if (!entry.hasAccount || !entry.hasValidIfsc || entry.isIncomplete) {
      amberEvidence.push(entry.label);
    }
  }

  for (const bankEntry of bankEntries) {
    if (!bankEntry.hasName) {
      amberEvidence.push(bankEntry.label);
    }
  }

  for (const bankEntry of bankEntries) {
    for (const uanEntry of uanEntries) {
      const accountResult = compareBankAccounts(
        bankEntry.doc.account,
        uanEntry.doc.account,
      );
      if (accountResult === "mismatch") {
        redEvidence.push(bankEntry.label, uanEntry.label);
      } else if (accountResult === "missing") {
        amberEvidence.push(bankEntry.label, uanEntry.label);
      }

      if (bankEntry.hasValidIfsc && uanEntry.hasValidIfsc) {
        if (bankEntry.normalizedIfsc !== uanEntry.normalizedIfsc) {
          redEvidence.push(bankEntry.label, uanEntry.label);
        }
      } else {
        amberEvidence.push(bankEntry.label, uanEntry.label);
      }

      const nameResult = compareNames(bankEntry.doc.name, uanEntry.doc.name);
      if (nameResult.status === "mismatch") {
        redEvidence.push(bankEntry.label, uanEntry.label);
      } else if (
        nameResult.status === "ambiguous" ||
        nameResult.status === "missing"
      ) {
        amberEvidence.push(bankEntry.label, uanEntry.label);
      }
    }
  }

  if (redEvidence.length > 0) {
    return {
      check: "bank",
      level: "red",
      values,
      evidence: uniqueLabels(redEvidence),
      explanation: null,
      fix: null,
    };
  }

  if (hasDuplicates || amberEvidence.length > 0) {
    return {
      check: "bank",
      level: "amber",
      values,
      evidence:
        amberEvidence.length > 0 && !hasDuplicates
          ? uniqueLabels(amberEvidence)
          : uniqueLabels(allEntries.map((entry) => entry.label)),
      explanation: null,
      fix: null,
    };
  }

  return {
    check: "bank",
    level: "green",
    values,
    evidence: uniqueLabels(allEntries.map((entry) => entry.label)),
    explanation: null,
    fix: null,
  };
}
