import type { DocumentType } from "@/types";
import {
  DEFAULT_EXTRACTION_LANGUAGE,
  DOCUMENT_TYPES,
  MAX_FILE_SIZE_BYTES,
  SUPPORTED_FILE_EXTENSIONS,
  SUPPORTED_MIME_TYPES,
} from "./extraction-utils";

const BCP47_LANGUAGE_REGEX = /^[a-z]{2,3}-[A-Z]{2}$/;

const SUPPORTED_EXT_SET = new Set<string>(SUPPORTED_FILE_EXTENSIONS);
const SUPPORTED_MIME_SET = new Set<string>(SUPPORTED_MIME_TYPES);
const DOCUMENT_TYPE_SET = new Set<string>(DOCUMENT_TYPES);

export interface FileLike {
  name: string;
  size: number;
  type: string;
}

export interface ValidationFailure {
  ok: false;
  status: number;
  error: string;
  details?: string;
}

export interface FileValidationSuccess {
  ok: true;
  extension: string;
}

export interface LanguageValidationSuccess {
  ok: true;
  language: string;
}

export interface ExtractionRequestValidationSuccess {
  ok: true;
  file: File;
  type: DocumentType;
  language: string;
}

export function getFileExtension(filename: string): string {
  const trimmed = filename.trim().toLowerCase();
  const lastDot = trimmed.lastIndexOf(".");
  if (lastDot <= 0 || lastDot === trimmed.length - 1) {
    return "";
  }
  return trimmed.slice(lastDot);
}

export function validateDocumentType(value: unknown): DocumentType | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim().toLowerCase();
  return DOCUMENT_TYPE_SET.has(normalized) ? (normalized as DocumentType) : null;
}

export function validateLanguage(
  value: unknown,
): LanguageValidationSuccess | ValidationFailure {
  if (value === null || value === undefined || value === "") {
    return { ok: true, language: DEFAULT_EXTRACTION_LANGUAGE };
  }

  if (typeof value !== "string") {
    return {
      ok: false,
      status: 400,
      error: "Invalid language parameter.",
      details: "Language must be a valid BCP-47 string such as en-IN or hi-IN.",
    };
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return { ok: true, language: DEFAULT_EXTRACTION_LANGUAGE };
  }

  if (!BCP47_LANGUAGE_REGEX.test(trimmed)) {
    return {
      ok: false,
      status: 400,
      error: "Invalid language code.",
      details: "Use a BCP-47 language code such as en-IN, hi-IN, ta-IN, or bn-IN.",
    };
  }

  return { ok: true, language: trimmed };
}

export function validateUploadedFile(
  file: FileLike | null | undefined,
): FileValidationSuccess | ValidationFailure {
  if (!file || typeof file !== "object") {
    return {
      ok: false,
      status: 400,
      error: "No document file provided.",
      details: "Attach a document using the 'file' form field.",
    };
  }

  if (typeof file.size !== "number" || file.size <= 0) {
    return {
      ok: false,
      status: 400,
      error: "Uploaded file is empty.",
      details: "Please select a non-empty document file.",
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      ok: false,
      status: 413,
      error: "File exceeds the 10 MB upload limit.",
      details: "Upload a smaller PDF, PNG, JPEG, TIFF, or DOCX file (max 10 MB).",
    };
  }

  const extension = getFileExtension(file.name ?? "");
  if (!extension || !SUPPORTED_EXT_SET.has(extension)) {
    return {
      ok: false,
      status: 415,
      error: "Unsupported file format.",
      details: "Allowed formats: PDF, PNG, JPG/JPEG, TIFF, and DOCX.",
    };
  }

  const mime = typeof file.type === "string" ? file.type.trim().toLowerCase() : "";
  if (mime && mime !== "application/octet-stream" && !SUPPORTED_MIME_SET.has(mime)) {
    return {
      ok: false,
      status: 415,
      error: "Unsupported file content type.",
      details: "Allowed formats: PDF, PNG, JPG/JPEG, TIFF, and DOCX.",
    };
  }

  return { ok: true, extension };
}

/**
 * Lightweight magic-byte check to reject disguised or corrupted files
 * before sending them to Sarvam Document AI.
 */
export function hasValidFileSignature(
  bytes: Uint8Array,
  extension: string,
): boolean {
  if (bytes.length < 4) {
    return false;
  }

  switch (extension) {
    case ".pdf":
      // %PDF
      return (
        bytes[0] === 0x25 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x44 &&
        bytes[3] === 0x46
      );
    case ".png":
      // 89 50 4E 47 0D 0A 1A 0A
      return (
        bytes.length >= 8 &&
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47 &&
        bytes[4] === 0x0d &&
        bytes[5] === 0x0a &&
        bytes[6] === 0x1a &&
        bytes[7] === 0x0a
      );
    case ".jpg":
    case ".jpeg":
      // FF D8 FF
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    case ".tif":
    case ".tiff":
      // II*\0 (little-endian) or MM\0* (big-endian)
      return (
        (bytes[0] === 0x49 &&
          bytes[1] === 0x49 &&
          bytes[2] === 0x2a &&
          bytes[3] === 0x00) ||
        (bytes[0] === 0x4d &&
          bytes[1] === 0x4d &&
          bytes[2] === 0x00 &&
          bytes[3] === 0x2a)
      );
    case ".docx":
      // ZIP local file header: PK\x03\x04
      return (
        bytes[0] === 0x50 &&
        bytes[1] === 0x4b &&
        bytes[2] === 0x03 &&
        bytes[3] === 0x04
      );
    default:
      return false;
  }
}

export async function validateExtractionFormData(
  formData: FormData,
): Promise<ExtractionRequestValidationSuccess | ValidationFailure> {
  const rawType = formData.get("type");
  const docType = validateDocumentType(rawType);
  if (!docType) {
    return {
      ok: false,
      status: 400,
      error: "Invalid or missing document type.",
      details: `Expected 'type' to be one of: ${DOCUMENT_TYPES.join(", ")}.`,
    };
  }

  const languageCheck = validateLanguage(formData.get("language"));
  if (!languageCheck.ok) {
    return languageCheck;
  }

  const rawFile = formData.get("file");
  if (!(rawFile instanceof File)) {
    return {
      ok: false,
      status: 400,
      error: "No document file provided.",
      details: "Attach one document using the 'file' form field.",
    };
  }

  const fileCheck = validateUploadedFile(rawFile);
  if (!fileCheck.ok) {
    return fileCheck;
  }

  const headerSlice = new Uint8Array(await rawFile.slice(0, 16).arrayBuffer());
  if (!hasValidFileSignature(headerSlice, fileCheck.extension)) {
    return {
      ok: false,
      status: 422,
      error: "File appears corrupted or does not match its extension.",
      details: "Please re-export or upload a valid PDF, PNG, JPEG, TIFF, or DOCX document.",
    };
  }

  return {
    ok: true,
    file: rawFile,
    type: docType,
    language: languageCheck.language,
  };
}
