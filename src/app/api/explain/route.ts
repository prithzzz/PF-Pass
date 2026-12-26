import { generateExplanations } from "@/lib/ai/explanation-generator";
import { isSupportedLanguage, type SupportedLanguage } from "@/lib/ai/types";
import { jsonError, jsonSuccess } from "@/lib/utils/response";
import type { VerificationFlag, VerificationLevel } from "@/types";

const VALID_LEVELS = new Set<VerificationLevel>(["red", "amber", "green"]);

function isValidFlag(value: unknown): value is VerificationFlag {
  if (!value || typeof value !== "object") {
    return false;
  }

  const flag = value as Record<string, unknown>;
  if (typeof flag.check !== "string" || flag.check.trim().length === 0) {
    return false;
  }

  if (
    typeof flag.level !== "string" ||
    !VALID_LEVELS.has(flag.level as VerificationLevel)
  ) {
    return false;
  }

  if (!flag.values || typeof flag.values !== "object" || Array.isArray(flag.values)) {
    return false;
  }

  for (const entry of Object.values(flag.values as Record<string, unknown>)) {
    if (entry !== null && typeof entry !== "string") {
      return false;
    }
  }

  return true;
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  if (!body || typeof body !== "object") {
    return jsonError("Request body must be a JSON object.", 400);
  }

  const payload = body as Record<string, unknown>;
  if (!Array.isArray(payload.flags) || !payload.flags.every(isValidFlag)) {
    return jsonError(
      "Field 'flags' must be a valid array of verification flags.",
      400,
    );
  }

  let language: SupportedLanguage = "en-IN";
  if (payload.language !== undefined) {
    if (!isSupportedLanguage(payload.language)) {
      return jsonError("Unsupported language code.", 400);
    }
    language = payload.language;
  }

  const result = await generateExplanations(payload.flags, language);
  return jsonSuccess(result);
}
