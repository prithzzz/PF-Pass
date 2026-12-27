import type { VerificationFlag, VerificationLevel } from "@/types";
import {
  buildExplanationSystemPrompt,
  buildExplanationUserPrompt,
  DEFAULT_DISCLAIMER,
  sanitizeFlagValues,
} from "./prompt-templates";
import { callSarvam105B } from "./sarvam-105b";
import type {
  ExplainResponse,
  FlagExplanation,
  SupportedLanguage,
} from "./types";

const MAX_SPOKEN_CHARS = 600;

const CHECK_LABELS: Record<string, string> = {
  name: "Name check",
  dob: "Date of birth check",
  fatherName: "Father's name check",
  exitDate: "Exit date check",
  bank: "Bank details check",
};

function getCheckTitle(check: string): string {
  return CHECK_LABELS[check] ?? `${check} check`;
}

function formatValuesList(values: Record<string, string | null>): string {
  const masked = sanitizeFlagValues(values);
  const parts = Object.entries(masked).map(
    ([source, value]) => `${source}: ${value ?? "not found"}`,
  );
  return parts.length > 0 ? parts.join(", ") : "no values available";
}

function buildFallbackItem(flag: VerificationFlag): FlagExplanation {
  const title = getCheckTitle(flag.check);
  const summaryValues = formatValuesList(flag.values);

  if (flag.level === "green") {
    return {
      check: flag.check,
      level: flag.level,
      title,
      explanation: `No discrepancy was detected in the available documents (${summaryValues}).`,
      fixSteps: ["No correction appears necessary based on the provided documents."],
    };
  }

  if (flag.level === "amber") {
    return {
      check: flag.check,
      level: flag.level,
      title,
      explanation: `Some information is missing or needs manual review (${summaryValues}). This is not a confirmed mismatch.`,
      fixSteps: [
        "Verify the missing or unclear field directly against your original documents and UAN profile.",
        "If a detail is missing in your records, update or confirm it through official EPFO or employer channels before submitting a claim.",
      ],
    };
  }

  return {
    check: flag.check,
    level: flag.level,
    title,
    explanation: `A potential mismatch was detected across the provided documents (${summaryValues}).`,
    fixSteps: [
      "Compare the original documents carefully to confirm which value is correct.",
      "Request the required correction through official EPFO, employer, bank, or document-issuing channels before submitting your claim.",
    ],
  };
}

function buildFallbackResponse(
  flags: VerificationFlag[],
  language: SupportedLanguage,
): ExplainResponse {
  const items = flags.map(buildFallbackItem);
  const redCount = flags.filter((flag) => flag.level === "red").length;
  const amberCount = flags.filter((flag) => flag.level === "amber").length;

  let summary = "No discrepancies were detected in the available documents.";
  if (redCount > 0 && amberCount > 0) {
    summary = `${redCount} potential mismatch(es) and ${amberCount} item(s) needing manual review were found.`;
  } else if (redCount > 0) {
    summary = `${redCount} potential mismatch(es) were detected and should be reviewed before submitting a claim.`;
  } else if (amberCount > 0) {
    summary = `${amberCount} item(s) have missing or uncertain information and need manual review.`;
  }

  return {
    language,
    summary,
    spokenSummary: summary.slice(0, MAX_SPOKEN_CHARS),
    items,
    disclaimer: DEFAULT_DISCLAIMER,
    source: "fallback",
  };
}

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((entry) => typeof entry === "string" && entry.trim().length > 0)
  );
}

function normalizeParsedItem(
  raw: unknown,
  expectedFlag: VerificationFlag,
): FlagExplanation {
  if (!raw || typeof raw !== "object") {
    return buildFallbackItem(expectedFlag);
  }

  const candidate = raw as Record<string, unknown>;
  const fallback = buildFallbackItem(expectedFlag);

  const explanation = isNonEmptyString(candidate.explanation)
    ? candidate.explanation.trim()
    : fallback.explanation;

  const title = isNonEmptyString(candidate.title)
    ? candidate.title.trim()
    : fallback.title;

  const fixSteps =
    isStringArray(candidate.fixSteps) && candidate.fixSteps.length > 0
      ? candidate.fixSteps.map((step) => step.trim())
      : fallback.fixSteps;

  // Always preserve deterministic check name & level from Module B.
  const level: VerificationLevel = expectedFlag.level;

  return {
    check: expectedFlag.check,
    level,
    title,
    explanation,
    fixSteps,
  };
}

function parseExplainJson(
  rawContent: string,
  flags: VerificationFlag[],
  language: SupportedLanguage,
): ExplainResponse | null {
  try {
    const cleaned = stripCodeFences(rawContent);
    const parsed = JSON.parse(cleaned) as Record<string, unknown>;

    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
    const byCheck = new Map<string, unknown>();
    for (const item of rawItems) {
      if (item && typeof item === "object") {
        const key = (item as Record<string, unknown>).check;
        if (typeof key === "string") {
          byCheck.set(key, item);
        }
      }
    }

    const items = flags.map((flag, index) => {
      const matched = byCheck.get(flag.check) ?? rawItems[index];
      return normalizeParsedItem(matched, flag);
    });

    const fallback = buildFallbackResponse(flags, language);
    const summary = isNonEmptyString(parsed.summary)
      ? parsed.summary.trim()
      : fallback.summary;

    const spokenSummaryRaw = isNonEmptyString(parsed.spokenSummary)
      ? parsed.spokenSummary.trim()
      : summary;

    const spokenSummary =
      spokenSummaryRaw.length > MAX_SPOKEN_CHARS
        ? spokenSummaryRaw.slice(0, MAX_SPOKEN_CHARS - 3).trimEnd() + "..."
        : spokenSummaryRaw;

    const disclaimer = isNonEmptyString(parsed.disclaimer)
      ? parsed.disclaimer.trim()
      : DEFAULT_DISCLAIMER;

    return {
      language,
      summary,
      spokenSummary,
      items,
      disclaimer,
      source: "sarvam-105b",
    };
  } catch {
    return null;
  }
}

export async function generateExplanations(
  flags: VerificationFlag[],
  language: SupportedLanguage,
): Promise<ExplainResponse> {
  if (flags.length === 0) {
    return {
      language,
      summary: "No verification flags were provided.",
      spokenSummary: "No verification flags were provided.",
      items: [],
      disclaimer: DEFAULT_DISCLAIMER,
      source: "fallback",
    };
  }

  try {
    const systemPrompt = buildExplanationSystemPrompt(language);
    const userPrompt = buildExplanationUserPrompt(flags, language);

    const result = await callSarvam105B({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.2,
      maxTokens: 1500,
    });

    const parsed = parseExplainJson(result.content, flags, language);
    if (parsed) {
      return parsed;
    }
  } catch {
    // Gracefully fall back without logging document data or secrets.
  }

  return buildFallbackResponse(flags, language);
}
