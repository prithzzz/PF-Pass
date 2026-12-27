import type { ExtractedDocument, VerificationFlag, VerificationLevel } from "@/types";

export const SUPPORTED_LANGUAGES = [
  "en-IN",
  "hi-IN",
  "ta-IN",
  "te-IN",
  "kn-IN",
  "ml-IN",
  "bn-IN",
  "mr-IN",
  "gu-IN",
  "pa-IN",
  "od-IN",
] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export interface LanguageOption {
  code: SupportedLanguage;
  label: string;
  nativeLabel: string;
}

export const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  { code: "en-IN", label: "English (India)", nativeLabel: "English" },
  { code: "hi-IN", label: "Hindi", nativeLabel: "हिन्दी" },
  { code: "ta-IN", label: "Tamil", nativeLabel: "தமிழ்" },
  { code: "te-IN", label: "Telugu", nativeLabel: "తెలుగు" },
  { code: "kn-IN", label: "Kannada", nativeLabel: "ಕನ್ನಡ" },
  { code: "ml-IN", label: "Malayalam", nativeLabel: "മലയാളം" },
  { code: "bn-IN", label: "Bengali", nativeLabel: "বাংলা" },
  { code: "mr-IN", label: "Marathi", nativeLabel: "मराठी" },
  { code: "gu-IN", label: "Gujarati", nativeLabel: "ગુજરાતી" },
  { code: "pa-IN", label: "Punjabi", nativeLabel: "ਪੰਜਾਬੀ" },
  { code: "od-IN", label: "Odia", nativeLabel: "ଓଡ଼ିଆ" },
] as const;

export interface ExplainRequest {
  flags: VerificationFlag[];
  docs?: ExtractedDocument[];
  language?: SupportedLanguage;
}

export interface FlagExplanation {
  check: string;
  level: VerificationLevel;
  title: string;
  explanation: string;
  fixSteps: string[];
}

export interface ExplainResponse {
  language: SupportedLanguage;
  summary: string;
  spokenSummary: string;
  items: FlagExplanation[];
  disclaimer: string;
  source: "sarvam-105b" | "fallback";
}

export interface SpeakRequest {
  text: string;
  language?: SupportedLanguage;
  speaker?: string;
  pace?: number;
}

export interface SpeakResponse {
  audioBase64: string;
  mimeType: "audio/wav";
  language: SupportedLanguage;
  truncated: boolean;
}

export function isSupportedLanguage(value: unknown): value is SupportedLanguage {
  return (
    typeof value === "string" &&
    (SUPPORTED_LANGUAGES as readonly string[]).includes(value)
  );
}
