import { describe, expect, it } from "vitest";
import {
  DOCUMENT_EXTRACTION_SCHEMAS,
  normalizeAccountValue,
  normalizeDateValue,
  normalizeIfscValue,
  normalizeTextValue,
} from "@/lib/extraction/extraction-utils";
import {
  calculateExtractionStatus,
  createFailedDocument,
  normalizeSarvamResult,
} from "@/lib/extraction/normalize-data";

describe("privacy schemas", () => {
  it("never asks Sarvam to extract Aadhaar or PAN numbers", () => {
    const aadhaarProps = Object.keys(DOCUMENT_EXTRACTION_SCHEMAS.aadhaar.properties);
    expect(aadhaarProps).toEqual(["name", "father_name", "dob"]);

    const panProps = Object.keys(DOCUMENT_EXTRACTION_SCHEMAS.pan.properties);
    expect(panProps).toEqual(["name", "father_name", "dob"]);
  });
});

describe("normalizeTextValue", () => {
  it("preserves original casing and collapses whitespace", () => {
    expect(normalizeTextValue("  Rahul   Kumar  ")).toBe("Rahul Kumar");
    expect(normalizeTextValue("RAHUL KR.")).toBe("RAHUL KR.");
  });

  it("returns null for empty or placeholder values", () => {
    expect(normalizeTextValue("")).toBeNull();
    expect(normalizeTextValue("N/A")).toBeNull();
    expect(normalizeTextValue("--")).toBeNull();
    expect(normalizeTextValue("null")).toBeNull();
    expect(normalizeTextValue(undefined)).toBeNull();
  });
});

describe("normalizeDateValue", () => {
  it("normalizes unambiguous ISO and named-month dates", () => {
    expect(normalizeDateValue("1998-05-12")).toBe("1998-05-12");
    expect(normalizeDateValue("1998/5/9")).toBe("1998-05-09");
    expect(normalizeDateValue("12 May 1998")).toBe("1998-05-12");
    expect(normalizeDateValue("12-MAY-1998")).toBe("1998-05-12");
    expect(normalizeDateValue("May 12, 1998")).toBe("1998-05-12");
    expect(normalizeDateValue("1st January 2020")).toBe("2020-01-01");
  });

  it("normalizes unambiguous numeric dates (day > 12 or day === month)", () => {
    expect(normalizeDateValue("25/05/1998")).toBe("1998-05-25");
    expect(normalizeDateValue("31-12-2024")).toBe("2024-12-31");
    expect(normalizeDateValue("05/05/1998")).toBe("1998-05-05");
  });

  it("returns null for ambiguous numeric dates instead of guessing", () => {
    expect(normalizeDateValue("03/04/1998")).toBeNull();
    expect(normalizeDateValue("12/05/1998")).toBeNull();
    expect(normalizeDateValue("05/25/1998")).toBeNull();
  });

  it("returns null for year-only, 2-digit years, and invalid calendar dates", () => {
    expect(normalizeDateValue("1998")).toBeNull();
    expect(normalizeDateValue("12/05/98")).toBeNull();
    expect(normalizeDateValue("31/02/1998")).toBeNull();
    expect(normalizeDateValue("2026-13-01")).toBeNull();
    expect(normalizeDateValue("unreadable")).toBeNull();
  });
});

describe("normalizeIfscValue & normalizeAccountValue", () => {
  it("normalizes valid IFSC codes and rejects invalid ones", () => {
    expect(normalizeIfscValue(" sbin 0001234 ")).toBe("SBIN0001234");
    expect(normalizeIfscValue("HDFC0000240")).toBe("HDFC0000240");
    expect(normalizeIfscValue("INVALID")).toBeNull();
    expect(normalizeIfscValue("SBIN1001234")).toBeNull();
  });

  it("normalizes valid bank account numbers and rejects garbage", () => {
    expect(normalizeAccountValue("1234 5678 9012")).toBe("123456789012");
    expect(normalizeAccountValue("1234-5678-9012")).toBe("123456789012");
    expect(normalizeAccountValue(123456789012)).toBe("123456789012");
    expect(normalizeAccountValue("XXXX1234")).toBeNull();
    expect(normalizeAccountValue("123")).toBeNull();
  });
});

describe("normalizeSarvamResult", () => {
  it("normalizes a complete PAN document and ignores unexpected fields", () => {
    const doc = normalizeSarvamResult("pan", {
      status: "completed",
      result: {
        name: "Rahul  Kumar",
        father_name: "Ramesh Kumar",
        dob: "1998-05-12",
        pan_number: "ABCDE1234F",
        account: "999999999999",
      },
      annotations: {
        name: { confidence: 0.96 },
        father_name: { confidence: 0.92 },
        dob: { confidence: 0.98 },
      },
    });

    expect(doc).toEqual({
      type: "pan",
      name: "Rahul Kumar",
      fatherName: "Ramesh Kumar",
      dob: "1998-05-12",
      account: null,
      ifsc: null,
      doj: null,
      doe: null,
      extractionStatus: "success",
      confidence: 0.95,
    });
  });

  it("keeps normalized bank account unmasked for verification and marks missing cheque name as partial", () => {
    const doc = normalizeSarvamResult("bank", {
      status: "completed",
      result: {
        name: null,
        account: "0011 2233 4455",
        ifsc: "sbin0001234",
      },
      annotations: {
        name: { confidence: 0 },
        account: { confidence: 0.94 },
        ifsc: { confidence: 0.9 },
      },
    });

    expect(doc).toEqual({
      type: "bank",
      name: null,
      fatherName: null,
      dob: null,
      account: "001122334455",
      ifsc: "SBIN0001234",
      doj: null,
      doe: null,
      extractionStatus: "partial",
      confidence: 0.92,
    });
  });

  it("marks UAN with missing exit date as partial rather than failed", () => {
    const doc = normalizeSarvamResult("uan", {
      status: "completed",
      result: {
        name: "Asha Devi",
        father_name: "Mohan Lal",
        dob: "25/08/1992",
        account: "12345678901234",
        ifsc: "ICIC0000123",
        doj: "01 Jun 2019",
        doe: null,
      },
      annotations: null,
    });

    expect(doc.extractionStatus).toBe("partial");
    expect(doc.dob).toBe("1992-08-25");
    expect(doc.doj).toBe("2019-06-01");
    expect(doc.doe).toBeNull();
    expect(doc.confidence).toBeNull();
  });

  it("returns failed when all expected fields are missing or unreadable", () => {
    const doc = normalizeSarvamResult("aadhaar", {
      status: "completed",
      result: {
        name: "N/A",
        father_name: "",
        dob: "03/04/1998", // ambiguous -> null
      },
    });

    expect(doc.extractionStatus).toBe("failed");
    expect(doc.dob).toBeNull();
    expect(doc.confidence).toBeNull();
  });

  it("marks partially_completed Sarvam jobs as partial even if fields exist", () => {
    const status = calculateExtractionStatus(
      "aadhaar",
      {
        name: "Rahul Kumar",
        fatherName: "Ramesh Kumar",
        dob: "1998-05-12",
        account: null,
        ifsc: null,
        doj: null,
        doe: null,
      },
      "partially_completed",
    );
    expect(status).toBe("partial");
  });

  it("creates a clean failed document matching the shared contract", () => {
    expect(createFailedDocument("uan")).toEqual({
      type: "uan",
      name: null,
      fatherName: null,
      dob: null,
      account: null,
      ifsc: null,
      doj: null,
      doe: null,
      extractionStatus: "failed",
      confidence: null,
    });
  });
});
