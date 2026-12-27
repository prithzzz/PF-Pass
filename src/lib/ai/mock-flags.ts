import type { ExtractedDocument, VerificationFlag } from "@/types";

/**
 * Synthetic mock verification results for developing and testing Module C
 * independently before Member 1 and Member 2 endpoints are integrated.
 */
export const MOCK_EXTRACTED_DOCS: ExtractedDocument[] = [
  {
    type: "aadhaar",
    name: "Rahul Kumar",
    fatherName: "Ramesh Kumar",
    dob: "1998-05-12",
    account: null,
    ifsc: null,
    doj: null,
    doe: null,
    extractionStatus: "success",
    confidence: 0.96,
  },
  {
    type: "pan",
    name: "Rahul Kr.",
    fatherName: "Ramesh Kumar Sharma",
    dob: "1998-05-12",
    account: null,
    ifsc: null,
    doj: null,
    doe: null,
    extractionStatus: "success",
    confidence: 0.94,
  },
  {
    type: "bank",
    name: null,
    fatherName: null,
    dob: null,
    account: "123456789012",
    ifsc: "SBIN0001234",
    doj: null,
    doe: null,
    extractionStatus: "partial",
    confidence: 0.88,
  },
  {
    type: "uan",
    name: "Rahul Kumar",
    fatherName: "Ramesh Kumar",
    dob: "1998-05-14",
    account: "123456789099",
    ifsc: "SBIN0001234",
    doj: "2021-06-01",
    doe: null,
    extractionStatus: "success",
    confidence: 0.95,
  },
];

export const MOCK_FLAGS_MIXED: VerificationFlag[] = [
  {
    check: "name",
    level: "red",
    values: {
      aadhaar: "Rahul Kumar",
      pan: "Rahul Kr.",
      uan: "Rahul Kumar",
    },
    evidence: ["Aadhaar", "PAN", "UAN Profile"],
    explanation: null,
    fix: null,
  },
  {
    check: "dob",
    level: "red",
    values: {
      aadhaar: "1998-05-12",
      pan: "1998-05-12",
      uan: "1998-05-14",
    },
    evidence: ["Aadhaar", "PAN", "UAN Profile"],
    explanation: null,
    fix: null,
  },
  {
    check: "fatherName",
    level: "red",
    values: {
      aadhaar: "Ramesh Kumar",
      pan: "Ramesh Kumar Sharma",
      uan: "Ramesh Kumar",
    },
    evidence: ["Aadhaar", "PAN", "UAN Profile"],
    explanation: null,
    fix: null,
  },
  {
    check: "exitDate",
    level: "amber",
    values: {
      uan: null,
    },
    evidence: ["UAN Profile"],
    explanation: null,
    fix: null,
  },
  {
    check: "bank",
    level: "red",
    values: {
      bankAccount: "123456789012",
      uanAccount: "123456789099",
      bankIfsc: "SBIN0001234",
      uanIfsc: "SBIN0001234",
      bankName: null,
    },
    evidence: ["Bank Passbook / Cheque", "UAN Profile"],
    explanation: null,
    fix: null,
  },
];

export const MOCK_FLAGS_ALL_GREEN: VerificationFlag[] = [
  {
    check: "name",
    level: "green",
    values: {
      aadhaar: "Rahul Kumar",
      pan: "Rahul Kumar",
      uan: "Rahul Kumar",
    },
    evidence: ["Aadhaar", "PAN", "UAN Profile"],
    explanation: null,
    fix: null,
  },
  {
    check: "dob",
    level: "green",
    values: {
      aadhaar: "1998-05-12",
      pan: "1998-05-12",
      uan: "1998-05-12",
    },
    evidence: ["Aadhaar", "PAN", "UAN Profile"],
    explanation: null,
    fix: null,
  },
  {
    check: "fatherName",
    level: "green",
    values: {
      aadhaar: "Ramesh Kumar",
      pan: "Ramesh Kumar",
      uan: "Ramesh Kumar",
    },
    evidence: ["Aadhaar", "PAN", "UAN Profile"],
    explanation: null,
    fix: null,
  },
  {
    check: "exitDate",
    level: "green",
    values: {
      uan: "2025-11-30",
    },
    evidence: ["UAN Profile"],
    explanation: null,
    fix: null,
  },
  {
    check: "bank",
    level: "green",
    values: {
      bankAccount: "123456789012",
      uanAccount: "123456789012",
      bankIfsc: "SBIN0001234",
      uanIfsc: "SBIN0001234",
      bankName: "Rahul Kumar",
    },
    evidence: ["Bank Passbook / Cheque", "UAN Profile"],
    explanation: null,
    fix: null,
  },
];

export const MOCK_FLAGS_MISSING_DATA: VerificationFlag[] = [
  {
    check: "name",
    level: "amber",
    values: {
      aadhaar: "Rahul Kumar",
      pan: null,
      uan: "Rahul Kumar",
    },
    evidence: ["Aadhaar", "PAN", "UAN Profile"],
    explanation: null,
    fix: null,
  },
  {
    check: "exitDate",
    level: "amber",
    values: {
      uan: null,
    },
    evidence: ["UAN Profile"],
    explanation: null,
    fix: null,
  },
];
