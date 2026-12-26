import { maskAadhaarNumber, maskAccountNumber } from "@/lib/utils/masking";
import type { VerificationFlag } from "@/types";
import { LANGUAGE_OPTIONS, type SupportedLanguage } from "./types";

const ACCOUNT_KEY_PATTERN = /account|acc/i;
const AADHAAR_KEY_PATTERN = /aadhaar|aadhar/i;

export const DEFAULT_DISCLAIMER =
  "PF Pass provides preliminary document checks only. It does not replace official EPFO verification or guarantee claim approval or rejection.";

function getLanguageName(code: SupportedLanguage): string {
  const match = LANGUAGE_OPTIONS.find((item) => item.code === code);
  return match ? `${match.label} (${match.nativeLabel})` : "English (India)";
}

/**
 * Masks potentially sensitive values before including them in an LLM prompt.
 */
export function sanitizeFlagValues(
  values: Record<string, string | null>,
): Record<string, string | null> {
  const sanitized: Record<string, string | null> = {};

  for (const [key, value] of Object.entries(values)) {
    if (value === null) {
      sanitized[key] = null;
      continue;
    }

    if (ACCOUNT_KEY_PATTERN.test(key)) {
      sanitized[key] = maskAccountNumber(value);
      continue;
    }

    if (AADHAAR_KEY_PATTERN.test(key)) {
      sanitized[key] = maskAadhaarNumber(value);
      continue;
    }

    sanitized[key] = value;
  }

  return sanitized;
}

export function sanitizeFlagsForPrompt(
  flags: VerificationFlag[],
): VerificationFlag[] {
  return flags.map((flag) => ({
    check: flag.check,
    level: flag.level,
    values: sanitizeFlagValues(flag.values),
    evidence: flag.evidence ?? [],
  }));
}

export function buildExplanationSystemPrompt(
  language: SupportedLanguage,
): string {
  const languageName = getLanguageName(language);

  return [
    "You are PF Pass Assistant, helping EPF claimants understand preliminary document verification results.",
    `Respond in simple, clear, respectful ${languageName}.`,
    "Strict grounding rules:",
    "1. Only explain the exact verification flags, statuses (red, amber, green), values, and evidence provided in the user JSON.",
    "2. Never invent missing document values, EPFO rules, form numbers, processing timelines, portal menu paths, or fees.",
    "3. Never guarantee EPF claim approval or rejection.",
    "4. Treat 'amber' as missing/uncertain information needing manual review — not a confirmed mismatch.",
    "5. Treat 'green' as no discrepancy detected in the available documents.",
    "6. Keep every explanation concise, practical, and easy for a first-time claimant to understand.",
    "7. Keep 'spokenSummary' natural for text-to-speech playback and under 600 characters.",
    "8. Return valid JSON ONLY (no markdown fences, no commentary) matching this exact schema:",
    JSON.stringify({
      summary: "1-2 sentence overall summary of the verification results.",
      spokenSummary: "Short plain-language summary suitable for audio playback.",
      items: [
        {
          check: "exact check name from input",
          level: "red | amber | green",
          title: "Short user-friendly heading for this check",
          explanation: "Simple explanation citing only the provided values/evidence",
          fixSteps: ["Actionable, conservative step 1", "Step 2"],
        },
      ],
      disclaimer: "Brief reminder that this is preliminary and not official EPFO verification.",
    }),
  ].join("\n");
}

export function buildExplanationUserPrompt(
  flags: VerificationFlag[],
  language: SupportedLanguage,
): string {
  const sanitizedFlags = sanitizeFlagsForPrompt(flags);

  return JSON.stringify(
    {
      targetLanguage: language,
      verificationFlags: sanitizedFlags,
      instruction:
        "Explain every flag in verificationFlags and suggest safe corrective steps without inventing EPFO rules.",
    },
    null,
    2,
  );
}
