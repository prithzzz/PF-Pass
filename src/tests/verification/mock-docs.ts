import type { ExtractedDocument } from "@/types";

export const SYNTHETIC_ACCOUNT_A = "000012345678";
export const SYNTHETIC_ACCOUNT_B = "000087654321";
export const SYNTHETIC_IFSC_A = "FAKE0001234";
export const SYNTHETIC_IFSC_B = "TEST0009999";

export const matchingDocs: ExtractedDocument[] = [
  {
    type: "aadhaar",
    name: "Asha Test User",
    fatherName: "Mohan Test Parent",
    dob: "1995-04-20",
    account: null,
    ifsc: null,
    doj: null,
    doe: null,
    extractionStatus: "success",
    confidence: 0.96,
  },
  {
    type: "pan",
    name: "  asha   test user ",
    fatherName: "Mohan Test Parent",
    dob: "1995-04-20",
    account: null,
    ifsc: null,
    doj: null,
    doe: null,
    extractionStatus: "success",
    confidence: 0.94,
  },
  {
    type: "bank",
    name: "Asha Test User",
    fatherName: null,
    dob: null,
    account: SYNTHETIC_ACCOUNT_A,
    ifsc: "fake0001234",
    doj: null,
    doe: null,
    extractionStatus: "success",
    confidence: 0.92,
  },
  {
    type: "uan",
    name: "Asha Test User",
    fatherName: "Mohan Test Parent",
    dob: "1995-04-20",
    account: "0000 1234-5678",
    ifsc: SYNTHETIC_IFSC_A,
    doj: "2020-01-10",
    doe: "2024-06-30",
    extractionStatus: "success",
    confidence: 0.95,
  },
];

export const mismatchedNameDocs: ExtractedDocument[] = [
  ...matchingDocs.filter((doc) => doc.type !== "pan"),
  {
    ...matchingDocs[1],
    name: "Different Sample Person",
  },
];

export const ambiguousNameDocs: ExtractedDocument[] = [
  ...matchingDocs.filter((doc) => doc.type !== "pan"),
  {
    ...matchingDocs[1],
    name: "Asha T. User",
  },
];

export const mismatchedDobDocs: ExtractedDocument[] = [
  ...matchingDocs.filter((doc) => doc.type !== "pan"),
  {
    ...matchingDocs[1],
    dob: "1995-05-20",
  },
];

export const mismatchedFatherNameDocs: ExtractedDocument[] = [
  ...matchingDocs.filter((doc) => doc.type !== "uan"),
  {
    ...matchingDocs[3],
    fatherName: "Other Test Guardian",
  },
];

export const exitBeforeJoiningDocs: ExtractedDocument[] = [
  ...matchingDocs.filter((doc) => doc.type !== "uan"),
  {
    ...matchingDocs[3],
    doj: "2024-06-01",
    doe: "2024-01-15",
  },
];

export const mismatchedBankAccountDocs: ExtractedDocument[] = [
  ...matchingDocs.filter((doc) => doc.type !== "bank"),
  {
    ...matchingDocs[2],
    account: SYNTHETIC_ACCOUNT_B,
  },
];

export const mismatchedIfscDocs: ExtractedDocument[] = [
  ...matchingDocs.filter((doc) => doc.type !== "bank"),
  {
    ...matchingDocs[2],
    ifsc: SYNTHETIC_IFSC_B,
  },
];

export const missingFieldsDocs: ExtractedDocument[] = [
  {
    type: "aadhaar",
    name: "Asha Test User",
    fatherName: null,
    dob: "1995-04-20",
    account: null,
    ifsc: null,
    doj: null,
    doe: null,
    extractionStatus: "success",
  },
  {
    type: "pan",
    name: "Asha Test User",
    fatherName: "Mohan Test Parent",
    dob: null,
    account: null,
    ifsc: null,
    doj: null,
    doe: null,
    extractionStatus: "success",
  },
  {
    type: "bank",
    name: null,
    fatherName: null,
    dob: null,
    account: SYNTHETIC_ACCOUNT_A,
    ifsc: null,
    doj: null,
    doe: null,
    extractionStatus: "success",
  },
  {
    type: "uan",
    name: "Asha Test User",
    fatherName: null,
    dob: "1995-04-20",
    account: SYNTHETIC_ACCOUNT_A,
    ifsc: SYNTHETIC_IFSC_A,
    doj: "2020-01-10",
    doe: "   ",
    extractionStatus: "success",
  },
];

export const partialOrFailedDocs: ExtractedDocument[] = [
  {
    ...matchingDocs[0],
    extractionStatus: "partial",
  },
  {
    ...matchingDocs[1],
    extractionStatus: "success",
  },
  {
    ...matchingDocs[2],
    extractionStatus: "failed",
  },
  {
    ...matchingDocs[3],
    extractionStatus: "partial",
  },
];

export const duplicateDocs: ExtractedDocument[] = [
  ...matchingDocs,
  {
    ...matchingDocs[1],
  },
  {
    ...matchingDocs[2],
  },
  {
    ...matchingDocs[3],
  },
];

export const invalidFormatDocs: ExtractedDocument[] = [
  {
    ...matchingDocs[0],
    dob: "2023-02-29",
  },
  {
    ...matchingDocs[1],
    dob: "1995-04-20",
  },
  {
    ...matchingDocs[2],
    ifsc: "BADIFSC",
  },
  {
    ...matchingDocs[3],
    doe: "30-06-2024",
  },
];
