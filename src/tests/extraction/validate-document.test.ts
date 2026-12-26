import { describe, expect, it } from "vitest";
import { MAX_FILE_SIZE_BYTES } from "@/lib/extraction/extraction-utils";
import {
  getFileExtension,
  hasValidFileSignature,
  validateDocumentType,
  validateExtractionFormData,
  validateLanguage,
  validateUploadedFile,
} from "@/lib/extraction/validate-document";

const PNG_HEADER = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const PDF_HEADER = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
const JPEG_HEADER = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

describe("validateDocumentType", () => {
  it("accepts all supported document types case-insensitively", () => {
    expect(validateDocumentType("aadhaar")).toBe("aadhaar");
    expect(validateDocumentType("PAN")).toBe("pan");
    expect(validateDocumentType(" Bank ")).toBe("bank");
    expect(validateDocumentType("uan")).toBe("uan");
  });

  it("rejects unknown or non-string document types", () => {
    expect(validateDocumentType("passport")).toBeNull();
    expect(validateDocumentType("")).toBeNull();
    expect(validateDocumentType(null)).toBeNull();
    expect(validateDocumentType(123)).toBeNull();
  });
});

describe("validateLanguage", () => {
  it("defaults to en-IN when omitted or empty", () => {
    expect(validateLanguage(null)).toEqual({ ok: true, language: "en-IN" });
    expect(validateLanguage(undefined)).toEqual({ ok: true, language: "en-IN" });
    expect(validateLanguage("")).toEqual({ ok: true, language: "en-IN" });
    expect(validateLanguage("   ")).toEqual({ ok: true, language: "en-IN" });
  });

  it("accepts valid BCP-47 language codes", () => {
    expect(validateLanguage("en-IN")).toEqual({ ok: true, language: "en-IN" });
    expect(validateLanguage("hi-IN")).toEqual({ ok: true, language: "hi-IN" });
    expect(validateLanguage("ta-IN")).toEqual({ ok: true, language: "ta-IN" });
  });

  it("rejects malformed language codes", () => {
    const result = validateLanguage("english");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(400);
    }
  });
});

describe("validateUploadedFile", () => {
  it("accepts valid PDF, PNG, JPG, TIFF, and DOCX files within 10 MB", () => {
    expect(
      validateUploadedFile({ name: "pan.pdf", size: 2048, type: "application/pdf" }),
    ).toEqual({ ok: true, extension: ".pdf" });
    expect(
      validateUploadedFile({ name: "aadhaar.png", size: 5000, type: "image/png" }),
    ).toEqual({ ok: true, extension: ".png" });
    expect(
      validateUploadedFile({ name: "cheque.jpg", size: 5000, type: "image/jpeg" }),
    ).toEqual({ ok: true, extension: ".jpg" });
    expect(
      validateUploadedFile({ name: "uan.tiff", size: 5000, type: "image/tiff" }),
    ).toEqual({ ok: true, extension: ".tiff" });
    expect(
      validateUploadedFile({
        name: "summary.docx",
        size: 5000,
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      }),
    ).toEqual({ ok: true, extension: ".docx" });
  });

  it("rejects missing or empty files with 400", () => {
    const missing = validateUploadedFile(null);
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.status).toBe(400);

    const empty = validateUploadedFile({ name: "pan.png", size: 0, type: "image/png" });
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.status).toBe(400);
  });

  it("rejects files over 10 MB with 413", () => {
    const oversized = validateUploadedFile({
      name: "large.pdf",
      size: MAX_FILE_SIZE_BYTES + 1,
      type: "application/pdf",
    });
    expect(oversized.ok).toBe(false);
    if (!oversized.ok) expect(oversized.status).toBe(413);
  });

  it("rejects unsupported extensions and MIME types with 415", () => {
    const gif = validateUploadedFile({
      name: "anim.gif",
      size: 1024,
      type: "image/gif",
    });
    expect(gif.ok).toBe(false);
    if (!gif.ok) expect(gif.status).toBe(415);

    const mismatch = validateUploadedFile({
      name: "fake.png",
      size: 1024,
      type: "text/plain",
    });
    expect(mismatch.ok).toBe(false);
    if (!mismatch.ok) expect(mismatch.status).toBe(415);
  });
});

describe("getFileExtension & hasValidFileSignature", () => {
  it("extracts lowercase extensions safely", () => {
    expect(getFileExtension("PAN_CARD.PDF")).toBe(".pdf");
    expect(getFileExtension("noext")).toBe("");
    expect(getFileExtension(".hidden")).toBe("");
  });

  it("validates file magic bytes and rejects disguised files", () => {
    expect(hasValidFileSignature(PNG_HEADER, ".png")).toBe(true);
    expect(hasValidFileSignature(PDF_HEADER, ".pdf")).toBe(true);
    expect(hasValidFileSignature(JPEG_HEADER, ".jpg")).toBe(true);
    expect(hasValidFileSignature(new TextEncoder().encode("not a png"), ".png")).toBe(
      false,
    );
  });
});

describe("validateExtractionFormData", () => {
  it("accepts a valid single-document FormData request", async () => {
    const form = new FormData();
    form.append("type", "pan");
    form.append("file", new File([PNG_HEADER], "synthetic-pan.png", { type: "image/png" }));

    const result = await validateExtractionFormData(form);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.type).toBe("pan");
      expect(result.language).toBe("en-IN");
      expect(result.file.name).toBe("synthetic-pan.png");
    }
  });

  it("accepts an optional language override", async () => {
    const form = new FormData();
    form.append("type", "aadhaar");
    form.append("language", "hi-IN");
    form.append("file", new File([PDF_HEADER], "synthetic-aadhaar.pdf", { type: "application/pdf" }));

    const result = await validateExtractionFormData(form);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.language).toBe("hi-IN");
    }
  });

  it("rejects disguised files whose content does not match extension with 422", async () => {
    const form = new FormData();
    form.append("type", "bank");
    form.append("file", new File(["hello world"], "cheque.png", { type: "image/png" }));

    const result = await validateExtractionFormData(form);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.status).toBe(422);
  });
});
