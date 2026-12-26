import { getSarvamApiKey, SarvamApiError } from "@/lib/ai/sarvam-105b";
import type { SupportedLanguage } from "@/lib/ai/types";

/**
 * Server-side client for Sarvam Bulbul Text-to-Speech REST API.
 * Official endpoint: POST https://api.sarvam.ai/text-to-speech
 */

const SARVAM_TTS_ENDPOINT = "https://api.sarvam.ai/text-to-speech";
const DEFAULT_TTS_MODEL = "bulbul:v3";
const DEFAULT_SPEAKER = "shubh";
const DEFAULT_TIMEOUT_MS = 30_000;

export const BULBUL_MAX_CHARS = 2500;

export interface BulbulSynthesizeOptions {
  text: string;
  language: SupportedLanguage;
  speaker?: string;
  pace?: number;
  sampleRate?: 8000 | 16000 | 22050 | 24000;
  timeoutMs?: number;
}

export interface BulbulSynthesizeResult {
  audioBase64: string;
  mimeType: "audio/wav";
  language: SupportedLanguage;
  truncated: boolean;
}

interface SarvamTtsResponse {
  request_id?: string;
  audios?: string[];
}

export function truncateForBulbul(text: string): {
  text: string;
  truncated: boolean;
} {
  const cleaned = text.trim();
  if (cleaned.length <= BULBUL_MAX_CHARS) {
    return { text: cleaned, truncated: false };
  }

  return {
    text: cleaned.slice(0, BULBUL_MAX_CHARS - 3).trimEnd() + "...",
    truncated: true,
  };
}

export async function synthesizeWithBulbul(
  options: BulbulSynthesizeOptions,
): Promise<BulbulSynthesizeResult> {
  const { text, truncated } = truncateForBulbul(options.text);
  if (!text) {
    throw new SarvamApiError("Text is required for speech synthesis.", 400);
  }

  const apiKey = getSarvamApiKey();
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
  );

  try {
    const response = await fetch(SARVAM_TTS_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        text,
        language_code: options.language,
        model: DEFAULT_TTS_MODEL,
        speaker: options.speaker ?? DEFAULT_SPEAKER,
        pace: options.pace ?? 1.0,
        speech_sample_rate: options.sampleRate ?? 24000,
        enable_preprocessing: true,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new SarvamApiError(
        `Sarvam Bulbul request failed with status ${response.status}.`,
        response.status >= 500 ? 502 : response.status,
      );
    }

    const data = (await response.json()) as SarvamTtsResponse;
    const audioBase64 = data.audios?.[0];

    if (!audioBase64) {
      throw new SarvamApiError("Sarvam Bulbul returned no audio data.", 502);
    }

    return {
      audioBase64,
      mimeType: "audio/wav",
      language: options.language,
      truncated,
    };
  } catch (error) {
    if (error instanceof SarvamApiError) {
      throw error;
    }

    if (error instanceof Error && error.name === "AbortError") {
      throw new SarvamApiError("Sarvam Bulbul request timed out.", 504);
    }

    throw new SarvamApiError("Unable to reach Sarvam Bulbul service.", 502);
  } finally {
    clearTimeout(timer);
  }
}
