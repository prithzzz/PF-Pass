import { maskAccountNumber } from "@/lib/utils/masking";

const HARMLESS_PUNCTUATION_APOSTROPHES = /['’`]/g;
const HARMLESS_PUNCTUATION_SEPARATORS = /[.,\-_/()]+/g;
const REPEATED_WHITESPACE = /\s+/g;

const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const BANK_ACCOUNT_SEPARATORS = /[\s-]+/g;

const HONORIFICS = new Set(["mr", "mrs", "ms", "dr", "shri", "smt", "ku", "kum"]);

const COMMON_ABBREVIATION_EXPANSIONS: Record<string, string[]> = {
  kr: ["kumar"],
  km: ["kumari"],
  kmt: ["kumari"],
  md: ["mohammad", "mohammed", "muhammad", "mohd"],
  mohd: ["mohammad", "mohammed", "muhammad"],
  mhd: ["mohammad", "mohammed", "muhammad"],
  muhd: ["mohammad", "mohammed", "muhammad"],
  sk: ["sheikh", "shaikh"],
  ch: ["chaudhary", "choudhary", "chandra"],
  pd: ["prasad"],
  pr: ["prasad", "prakash", "pratap"],
};

export interface NameComparisonResult {
  status: "missing" | "exact" | "ambiguous" | "mismatch";
  originals: [string | null, string | null];
  normalized: [string | null, string | null];
}

export type BankAccountComparisonResult = "missing" | "match" | "mismatch";

/**
 * Removes harmless punctuation for comparison while leaving the input string untouched.
 * Apostrophes are removed directly (e.g. "D'Souza" -> "DSouza") and separators such as
 * periods, commas, hyphens, underscores, slashes, and parentheses become spaces so
 * initials like "R.K." stay separated as "R K".
 */
export function stripHarmlessPunctuation(value: string): string {
  return value
    .replace(HARMLESS_PUNCTUATION_APOSTROPHES, "")
    .replace(HARMLESS_PUNCTUATION_SEPARATORS, " ");
}

/**
 * Normalizes a name for comparison by trimming, stripping harmless punctuation,
 * converting to lowercase, and collapsing repeated spaces.
 * Does NOT expand abbreviations or remove initials.
 */
export function normalizeName(
  value: string | null | undefined,
): string | null {
  if (!value) {
    return null;
  }

  const cleaned = stripHarmlessPunctuation(value)
    .toLowerCase()
    .replace(REPEATED_WHITESPACE, " ")
    .trim();

  return cleaned.length > 0 ? cleaned : null;
}

/**
 * Checks whether a name contains single-letter initials, dotted abbreviations
 * (such as "Kr." or "Sh."), honorifics, or known common abbreviations.
 */
export function hasInitialOrAbbreviation(
  value: string | null | undefined,
): boolean {
  if (!value) {
    return false;
  }

  const rawTokens = value.trim().split(REPEATED_WHITESPACE);
  if (rawTokens.some((token) => token.includes("."))) {
    return true;
  }

  const normalized = normalizeName(value);
  if (!normalized) {
    return false;
  }

  const tokens = normalized.split(" ");
  return tokens.some(
    (token) =>
      token.length === 1 ||
      HONORIFICS.has(token) ||
      token in COMMON_ABBREVIATION_EXPANSIONS,
  );
}

function getDottedTokenSet(value: string): Set<string> {
  const result = new Set<string>();
  const rawTokens = value.trim().split(REPEATED_WHITESPACE);

  for (const rawToken of rawTokens) {
    if (!rawToken.includes(".")) {
      continue;
    }

    const parts = rawToken.split(".");
    for (const part of parts) {
      const cleaned = part
        .replace(HARMLESS_PUNCTUATION_APOSTROPHES, "")
        .replace(/[^a-zA-Z0-9]/g, "")
        .toLowerCase();
      if (cleaned.length > 0) {
        result.add(cleaned);
      }
    }
  }

  return result;
}

function isTokenAbbreviationPair(
  tokenA: string,
  tokenB: string,
  dottedA: Set<string>,
  dottedB: Set<string>,
): boolean {
  if (tokenA === tokenB) {
    return false;
  }

  // Single-letter initial matching the first letter of the other token (e.g. "k" vs "kumar")
  if (tokenA.length === 1 && tokenB.startsWith(tokenA)) {
    return true;
  }
  if (tokenB.length === 1 && tokenA.startsWith(tokenB)) {
    return true;
  }

  // Known common abbreviation (e.g. "kr" vs "kumar")
  if (COMMON_ABBREVIATION_EXPANSIONS[tokenA]?.includes(tokenB)) {
    return true;
  }
  if (COMMON_ABBREVIATION_EXPANSIONS[tokenB]?.includes(tokenA)) {
    return true;
  }

  // Period-marked abbreviation in the original text (e.g. "Sh." vs "Sharma")
  if (
    dottedA.has(tokenA) &&
    tokenA.length >= 2 &&
    tokenB.startsWith(tokenA)
  ) {
    return true;
  }
  if (
    dottedB.has(tokenB) &&
    tokenB.length >= 2 &&
    tokenA.startsWith(tokenB)
  ) {
    return true;
  }

  return false;
}

function stripLeadingHonorific(tokens: string[]): string[] {
  if (tokens.length > 1 && HONORIFICS.has(tokens[0])) {
    return tokens.slice(1);
  }
  return tokens;
}

/**
 * Detects whether two names differ only due to plausible initials, abbreviations,
 * or leading honorifics. Never treats them as an exact match.
 */
export function isAmbiguousNamePair(
  first: string | null | undefined,
  second: string | null | undefined,
): boolean {
  const normA = normalizeName(first);
  const normB = normalizeName(second);

  if (!normA || !normB || normA === normB || !first || !second) {
    return false;
  }

  const tokensA = stripLeadingHonorific(normA.split(" "));
  const tokensB = stripLeadingHonorific(normB.split(" "));

  // Differed only by a leading honorific (e.g. "Mr Rahul Kumar" vs "Rahul Kumar")
  if (
    tokensA.length === tokensB.length &&
    tokensA.every((token, index) => token === tokensB[index])
  ) {
    return true;
  }

  if (tokensA.length !== tokensB.length) {
    return false;
  }

  const dottedA = getDottedTokenSet(first);
  const dottedB = getDottedTokenSet(second);

  let foundAbbreviationMatch = false;

  for (let i = 0; i < tokensA.length; i += 1) {
    const tokenA = tokensA[i];
    const tokenB = tokensB[i];

    if (tokenA === tokenB) {
      continue;
    }

    if (isTokenAbbreviationPair(tokenA, tokenB, dottedA, dottedB)) {
      foundAbbreviationMatch = true;
      continue;
    }

    return false;
  }

  return foundAbbreviationMatch;
}

/**
 * Compares two names while preserving the original extracted strings separately.
 * Ambiguous initials/abbreviations return "ambiguous" instead of "exact".
 */
export function compareNames(
  first: string | null | undefined,
  second: string | null | undefined,
): NameComparisonResult {
  const origA = first ?? null;
  const origB = second ?? null;
  const normA = normalizeName(first);
  const normB = normalizeName(second);

  if (!normA || !normB) {
    return {
      status: "missing",
      originals: [origA, origB],
      normalized: [normA, normB],
    };
  }

  if (normA === normB) {
    return {
      status: "exact",
      originals: [origA, origB],
      normalized: [normA, normB],
    };
  }

  if (isAmbiguousNamePair(first, second)) {
    return {
      status: "ambiguous",
      originals: [origA, origB],
      normalized: [normA, normB],
    };
  }

  return {
    status: "mismatch",
    originals: [origA, origB],
    normalized: [normA, normB],
  };
}

/**
 * Validates a strict YYYY-MM-DD date string, including real calendar validity
 * (e.g. rejects 2023-02-29 and 1998-04-31, accepts leap day 2024-02-29).
 */
export function isValidIsoDate(value: string | null | undefined): boolean {
  if (!value) {
    return false;
  }

  const trimmed = value.trim();
  const match = ISO_DATE_REGEX.exec(trimmed);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

/**
 * Returns a trimmed YYYY-MM-DD date string only if it is strictly valid;
 * otherwise returns null.
 */
export function normalizeDate(
  value: string | null | undefined,
): string | null {
  if (!value) {
    return null;
  }

  const trimmed = value.trim();
  return isValidIsoDate(trimmed) ? trimmed : null;
}

/**
 * Normalizes an IFSC code for case-insensitive comparison by trimming,
 * removing internal whitespace, and uppercasing.
 */
export function normalizeIfsc(
  value: string | null | undefined,
): string | null {
  if (!value) {
    return null;
  }

  const normalized = value.replace(REPEATED_WHITESPACE, "").toUpperCase();
  return normalized.length > 0 ? normalized : null;
}

/**
 * Checks whether a normalized IFSC code matches the standard 11-character format
 * (4 letters, '0', 6 alphanumeric characters).
 */
export function isValidIfscFormat(value: string | null | undefined): boolean {
  const normalized = normalizeIfsc(value);
  return normalized !== null && IFSC_REGEX.test(normalized);
}

/**
 * Internal helper — intentionally NOT exported so raw bank account numbers
 * are not accidentally leaked outside this module.
 * Only whitespace and hyphens are removed; leading zeros are preserved.
 */
function normalizeBankAccountInternal(
  value: string | null | undefined,
): string | null {
  if (!value) {
    return null;
  }

  const normalized = value.replace(BANK_ACCOUNT_SEPARATORS, "");
  return normalized.length > 0 ? normalized : null;
}

/**
 * Checks whether a bank account value is non-empty after trimming separators,
 * without exposing the raw value.
 */
export function hasUsableBankAccount(
  value: string | null | undefined,
): boolean {
  return normalizeBankAccountInternal(value) !== null;
}

/**
 * Compares two bank account numbers after removing spaces and hyphens,
 * without exposing, returning, or logging raw account values.
 */
export function compareBankAccounts(
  first: string | null | undefined,
  second: string | null | undefined,
): BankAccountComparisonResult {
  const normA = normalizeBankAccountInternal(first);
  const normB = normalizeBankAccountInternal(second);

  if (!normA || !normB) {
    return "missing";
  }

  return normA === normB ? "match" : "mismatch";
}

/**
 * Returns a masked representation of a bank account number for safe display
 * and API evidence values, reusing the shared masking utility.
 */
export function getMaskedBankAccount(
  value: string | null | undefined,
): string | null {
  return maskAccountNumber(value);
}
