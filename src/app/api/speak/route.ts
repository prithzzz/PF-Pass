import { SarvamApiError } from "@/lib/ai/sarvam-105b";
import { isSupportedLanguage, type SupportedLanguage } from "@/lib/ai/types";
import { synthesizeWithBulbul } from "@/lib/sarvam/bulbul";
import { jsonError, jsonSuccess } from "@/lib/utils/response";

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

  if (typeof payload.text !== "string" || payload.text.trim().length === 0) {
    return jsonError("Field 'text' must be a non-empty string.", 400);
  }

  let language: SupportedLanguage = "en-IN";
  if (payload.language !== undefined) {
    if (!isSupportedLanguage(payload.language)) {
      return jsonError("Unsupported language code.", 400);
    }
    language = payload.language;
  }

  let speaker: string | undefined;
  if (payload.speaker !== undefined) {
    if (typeof payload.speaker !== "string" || payload.speaker.trim().length === 0) {
      return jsonError("Field 'speaker' must be a non-empty string.", 400);
    }
    speaker = payload.speaker.trim();
  }

  let pace: number | undefined;
  if (payload.pace !== undefined) {
    if (
      typeof payload.pace !== "number" ||
      !Number.isFinite(payload.pace) ||
      payload.pace < 0.5 ||
      payload.pace > 2.0
    ) {
      return jsonError("Field 'pace' must be a number between 0.5 and 2.0.", 400);
    }
    pace = payload.pace;
  }

  try {
    const result = await synthesizeWithBulbul({
      text: payload.text,
      language,
      speaker,
      pace,
    });

    return jsonSuccess(result);
  } catch (error) {
    if (error instanceof SarvamApiError) {
      return jsonError(error.message, error.status);
    }

    return jsonError("Failed to generate audio.", 502);
  }
}
