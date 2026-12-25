export type DocumentType = "aadhaar" | "pan" | "bank" | "uan";

export type ExtractionStatus = "success" | "partial" | "failed";

export type VerificationLevel = "red" | "amber" | "green";

export interface ExtractedDocument {
  type: DocumentType;

  name: string | null;
  fatherName: string | null;
  dob: string | null;

  account: string | null;
  ifsc: string | null;

  doj: string | null;
  doe: string | null;

  extractionStatus: ExtractionStatus;

  confidence?: number | null;
}

export interface VerificationFlag {
  check: string;

  level: VerificationLevel;

  values: Record<string, string | null>;

  evidence?: string[];

  explanation?: string | null;
  fix?: string | null;
}

export interface ExtractionResponse {
  docs: ExtractedDocument[];
}

export interface VerificationResponse {
  flags: VerificationFlag[];
}

export interface PFPassResponse {
  docs: ExtractedDocument[];
  flags: VerificationFlag[];
}
