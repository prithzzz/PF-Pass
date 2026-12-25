import type { DocumentType, ExtractedDocument } from "@/types";

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const DEFAULT_EXTRACTION_LANGUAGE = "en-IN";

export const DOCUMENT_TYPES: readonly DocumentType[] = [
  "aadhaar",
  "pan",
  "bank",
  "uan",
] as const;

export const SUPPORTED_FILE_EXTENSIONS = [
  ".pdf",
  ".jpg",
  ".jpeg",
  ".png",
  ".tif",
  ".tiff",
  ".docx",
] as const;

export const SUPPORTED_MIME_TYPES: readonly string[] = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/tiff",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export const ACCEPT_ATTRIBUTE = [
  ".pdf",
  ".png",
  ".jpg",
  ".jpeg",
  ".tif",
  ".tiff",
  ".docx",
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/tiff",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
].join(",");

export interface LanguageOption {
  code: string;
  label: string;
}

/**
 * Subset of BCP-47 language codes documented by Sarvam Document AI.
 * Additional valid BCP-47 codes (e.g., as-IN, ur-IN) are also accepted by the API.
 */
export const COMMON_EXTRACTION_LANGUAGES: readonly LanguageOption[] = [
  { code: "en-IN", label: "English (India)" },
  { code: "hi-IN", label: "Hindi" },
  { code: "bn-IN", label: "Bengali" },
  { code: "gu-IN", label: "Gujarati" },
  { code: "kn-IN", label: "Kannada" },
  { code: "ml-IN", label: "Malayalam" },
  { code: "mr-IN", label: "Marathi" },
  { code: "od-IN", label: "Odia" },
  { code: "pa-IN", label: "Punjabi" },
  { code: "ta-IN", label: "Tamil" },
  { code: "te-IN", label: "Telugu" },
  { code: "ur-IN", label: "Urdu" },
] as const;

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  aadhaar: "Aadhaar Card",
  pan: "PAN Card",
  bank: "Bank Passbook / Cancelled Cheque",
  uan: "UAN Profile",
};

export const DOCUMENT_TYPE_DESCRIPTIONS: Record<DocumentType, string> = {
  aadhaar: "Extracts name, father's name, and date of birth. Aadhaar number is never extracted.",
  pan: "Extracts name, father's name, and date of birth.",
  bank: "Extracts account holder name, account number, and IFSC code.",
  uan: "Extracts personal details, bank details, date of joining, and date of exit.",
};

export type ExtractableFieldKey = keyof Pick<
  ExtractedDocument,
  "name" | "fatherName" | "dob" | "account" | "ifsc" | "doj" | "doe"
>;

export const FIELD_LABELS: Record<ExtractableFieldKey, string> = {
  name: "Full Name",
  fatherName: "Father's Name",
  dob: "Date of Birth",
  account: "Bank Account Number",
  ifsc: "IFSC Code",
  doj: "Date of Joining",
  doe: "Date of Exit",
};

export const DOCUMENT_EXPECTED_FIELDS: Record<
  DocumentType,
  readonly ExtractableFieldKey[]
> = {
  aadhaar: ["name", "fatherName", "dob"],
  pan: ["name", "fatherName", "dob"],
  bank: ["name", "account", "ifsc"],
  uan: ["name", "fatherName", "dob", "account", "ifsc", "doj", "doe"],
};

export interface JsonSchemaProperty {
  type: "string";
  description: string;
}

export interface DocumentExtractionSchema {
  type: "object";
  properties: Record<string, JsonSchemaProperty>;
}

/**
 * Inline JSON schemas for POST /doc-ai/v1/job/extract.
 * Only fields required by the shared PF Pass contract are requested.
 * Aadhaar and PAN numbers are deliberately excluded for privacy.
 */
export const DOCUMENT_EXTRACTION_SCHEMAS: Record<
  DocumentType,
  DocumentExtractionSchema
> = {
  aadhaar: {
    type: "object",
    properties: {
      name: {
        type: "string",
        description:
          "Full name of the Aadhaar cardholder exactly as printed. Return null if missing or unreadable.",
      },
      father_name: {
        type: "string",
        description:
          "Father's name printed after S/O, D/O, C/O, or Father label. Return null if not present or unreadable.",
      },
      dob: {
        type: "string",
        description:
          "Date of birth in YYYY-MM-DD format if day, month, and year are all printed and unambiguous. Return null if only year of birth is printed or if unreadable.",
      },
    },
  },
  pan: {
    type: "object",
    properties: {
      name: {
        type: "string",
        description:
          "Cardholder's full name exactly as printed on the PAN card. Return null if missing or unreadable.",
      },
      father_name: {
        type: "string",
        description:
          "Father's full name exactly as printed on the PAN card. Return null if missing or unreadable.",
      },
      dob: {
        type: "string",
        description:
          "Date of birth in YYYY-MM-DD format if day, month, and year are printed and unambiguous. Return null if unreadable.",
      },
    },
  },
  bank: {
    type: "object",
    properties: {
      name: {
        type: "string",
        description:
          "Printed account holder name on the passbook or cancelled cheque. Return null if no account holder name is printed or if unreadable.",
      },
      account: {
        type: "string",
        description:
          "Bank account number digits only, without spaces. Return null if missing or unreadable.",
      },
      ifsc: {
        type: "string",
        description:
          "11-character Indian IFSC code printed on the passbook or cheque. Return null if missing or unreadable.",
      },
    },
  },
  uan: {
    type: "object",
    properties: {
      name: {
        type: "string",
        description:
          "Member name exactly as shown on the EPFO UAN profile. Return null if missing or unreadable.",
      },
      father_name: {
        type: "string",
        description:
          "Father's or husband's name as shown on the UAN profile. Return null if missing or unreadable.",
      },
      dob: {
        type: "string",
        description:
          "Date of birth in YYYY-MM-DD format if day, month, and year are unambiguous. Return null if missing or unreadable.",
      },
      account: {
        type: "string",
        description:
          "Bank account number linked in the UAN profile (digits only). Return null if missing, masked, or unreadable.",
      },
      ifsc: {
        type: "string",
        description:
          "IFSC code linked to the bank account in the UAN profile. Return null if missing or unreadable.",
      },
      doj: {
        type: "string",
        description:
          "Date of joining in YYYY-MM-DD format if printed and unambiguous. Return null if missing or unreadable.",
      },
      doe: {
        type: "string",
        description:
          "Date of exit in YYYY-MM-DD format if printed and unambiguous. Return null if not updated, blank, or unreadable.",
      },
    },
  },
};

export const DOCUMENT_EXTRACTION_INSTRUCTIONS: Record<DocumentType, string> = {
  aadhaar:
    "Do NOT extract the 12-digit Aadhaar number or VID. Extract only name, father_name, and dob. Preserve spelling as printed. Format dates as YYYY-MM-DD when unambiguous (Indian Aadhaar cards print DD/MM/YYYY). Return null for missing, ambiguous, or unreadable fields.",
  pan:
    "Do NOT extract the PAN number. Extract only name, father_name, and dob. Preserve spelling as printed. Format dates as YYYY-MM-DD when unambiguous (Indian PAN cards print DD/MM/YYYY). Return null for missing, ambiguous, or unreadable fields.",
  bank:
    "Extract account holder name (only if printed on the document), bank account number, and IFSC code. If a cancelled cheque has no printed account holder name, return null for name. Return null for any unreadable or missing value.",
  uan:
    "Extract member name, father_name, dob, linked bank account number, IFSC code, date of joining (doj), and date of exit (doe). Preserve spelling as printed. Format dates as YYYY-MM-DD when unambiguous (EPFO portals typically show DD/MM/YYYY or DD-MMM-YYYY). Return null if date of exit is missing/blank or if any field is masked or unreadable.",
};

const EMPTY_PLACEHOLDERS = new Set([
  "",
  "-",
  "--",
  "---",
  "n/a",
  "na",
  "nil",
  "none",
  "null",
  "not available",
  "not applicable",
  "unreadable",
  "unknown",
]);

const MONTH_NAME_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const ACCOUNT_REGEX = /^\d{6,20}$/;

/**
 * Collapses whitespace and trims text while preserving original casing and spelling.
 * Returns null for empty strings, non-strings, or common placeholder markers.
 */
export function normalizeTextValue(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const collapsed = value.replace(/\s+/g, " ").trim();
  if (!collapsed) {
    return null;
  }

  if (EMPTY_PLACEHOLDERS.has(collapsed.toLowerCase())) {
    return null;
  }

  return collapsed;
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1900 || year > 2100) {
    return false;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function formatIsoDate(year: number, month: number, day: number): string | null {
  if (!isValidCalendarDate(year, month, day)) {
    return null;
  }

  const yyyy = String(year).padStart(4, "0");
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Normalizes a date string to ISO YYYY-MM-DD strictly without guessing.
 *
 * Accepted unambiguous inputs:
 * - YYYY-MM-DD, YYYY/MM/DD, YYYY.MM.DD (4-digit year first)
 * - Named month formats with 4-digit year (e.g., "12 May 1998", "12-MAY-1998", "May 12, 1998")
 * - Numeric DD/MM/YYYY (or -/.) ONLY when day > 12 (unambiguous) or day === month
 *
 * Returns null for ambiguous numeric dates (e.g., "03/04/1998"), 2-digit years,
 * year-only values, invalid calendar dates, or placeholders.
 */
export function normalizeDateValue(value: unknown): string | null {
  const cleaned = normalizeTextValue(value);
  if (!cleaned) {
    return null;
  }

  // Case 1: Year-first ISO-like format (YYYY-MM-DD, YYYY/MM/DD, YYYY.MM.DD)
  const yearFirstMatch = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(cleaned);
  if (yearFirstMatch) {
    const year = Number(yearFirstMatch[1]);
    const month = Number(yearFirstMatch[2]);
    const day = Number(yearFirstMatch[3]);
    return formatIsoDate(year, month, day);
  }

  // Case 2: Day-MonthName-Year (e.g., "12 May 1998", "12-May-1998", "12th May, 1998")
  const dmyTextMatch =
    /^(\d{1,2})(?:st|nd|rd|th)?[\s,./-]+([A-Za-z]+)[\s,./-]+(\d{4})$/.exec(
      cleaned,
    );
  if (dmyTextMatch) {
    const day = Number(dmyTextMatch[1]);
    const month = MONTH_NAME_MAP[dmyTextMatch[2].toLowerCase()];
    const year = Number(dmyTextMatch[3]);
    if (!month) {
      return null;
    }
    return formatIsoDate(year, month, day);
  }

  // Case 3: MonthName-Day-Year (e.g., "May 12, 1998", "May 12 1998")
  const mdyTextMatch =
    /^([A-Za-z]+)[\s,./-]+(\d{1,2})(?:st|nd|rd|th)?[\s,./-]+(\d{4})$/.exec(
      cleaned,
    );
  if (mdyTextMatch) {
    const month = MONTH_NAME_MAP[mdyTextMatch[1].toLowerCase()];
    const day = Number(mdyTextMatch[2]);
    const year = Number(mdyTextMatch[3]);
    if (!month) {
      return null;
    }
    return formatIsoDate(year, month, day);
  }

  // Case 4: Numeric A/B/YYYY — only accept when unambiguous (A > 12 or A === B)
  const numericMatch = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(cleaned);
  if (numericMatch) {
    const first = Number(numericMatch[1]);
    const second = Number(numericMatch[2]);
    const year = Number(numericMatch[3]);

    // Unambiguously DD/MM/YYYY when first > 12 and second <= 12
    if (first > 12 && second >= 1 && second <= 12) {
      return formatIsoDate(year, second, first);
    }

    // Identical day and month (e.g., 05/05/1998)
    if (first === second && first >= 1 && first <= 12) {
      return formatIsoDate(year, second, first);
    }

    // Otherwise ambiguous (e.g., 04/05/1998) or month-first without label (05/25/1998)
    return null;
  }

  return null;
}

/**
 * Normalizes an Indian IFSC code (uppercase, spaces stripped).
 * Returns null if missing or not matching ^[A-Z]{4}0[A-Z0-9]{6}$.
 */
export function normalizeIfscValue(value: unknown): string | null {
  const cleaned = normalizeTextValue(value);
  if (!cleaned) {
    return null;
  }

  const compact = cleaned.replace(/\s+/g, "").toUpperCase();
  return IFSC_REGEX.test(compact) ? compact : null;
}

/**
 * Normalizes a bank account number (spaces/hyphens stripped, digits only).
 * Kept unmasked ONLY in transient server-to-client verification responses;
 * must never be logged, persisted, or displayed unmasked in the UI.
 */
export function normalizeAccountValue(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    const asString = String(Math.trunc(value));
    return ACCOUNT_REGEX.test(asString) ? asString : null;
  }

  const cleaned = normalizeTextValue(value);
  if (!cleaned) {
    return null;
  }

  const compact = cleaned.replace(/[\s-]+/g, "");
  return ACCOUNT_REGEX.test(compact) ? compact : null;
}

/**
 * Safely logs non-PII diagnostic metadata. Never pass file bytes,
 * extracted field values, account numbers, names, or API keys.
 */
export function safeLogEvent(
  level: "info" | "warn" | "error",
  event: string,
  meta?: {
    docType?: DocumentType;
    jobId?: string;
    httpStatus?: number;
    errorCode?: string;
    sarvamStatus?: string;
  },
): void {
  const payload = {
    module: "document-intelligence",
    event,
    ...(meta?.docType ? { docType: meta.docType } : {}),
    ...(meta?.jobId ? { jobId: meta.jobId } : {}),
    ...(typeof meta?.httpStatus === "number" ? { httpStatus: meta.httpStatus } : {}),
    ...(meta?.errorCode ? { errorCode: meta.errorCode } : {}),
    ...(meta?.sarvamStatus ? { sarvamStatus: meta.sarvamStatus } : {}),
  };

  if (level === "error") {
    console.error(JSON.stringify(payload));
  } else if (level === "warn") {
    console.warn(JSON.stringify(payload));
  } else {
    console.info(JSON.stringify(payload));
  }
}
