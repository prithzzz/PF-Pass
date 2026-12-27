/**
 * Server-side client for Sarvam 105B chat completions API.
 * Official endpoint: POST https://api.sarvam.ai/v2/chat/completions
 */

const SARVAM_CHAT_ENDPOINT = "https://api.sarvam.ai/v2/chat/completions";
const DEFAULT_MODEL = "sarvam-105b";
const DEFAULT_TIMEOUT_MS = 30_000;

export interface ChatMessage {
  role: "system" | "developer" | "user" | "assistant";
  content: string;
}

export interface Sarvam105BOptions {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  model?: "sarvam-105b" | "sarvam-105b-conversations";
  timeoutMs?: number;
}

export interface Sarvam105BResult {
  content: string;
  model: string;
}

interface SarvamChatResponse {
  model?: string;
  choices?: Array<{
    message?: {
      role?: string;
      content?: string | null;
    };
  }>;
}

export class SarvamApiError extends Error {
  readonly status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = "SarvamApiError";
    this.status = status;
  }
}

export function getSarvamApiKey(): string {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) {
    throw new SarvamApiError("SARVAM_API_KEY is not configured on the server.", 500);
  }
  return key;
}

export async function callSarvam105B(
  options: Sarvam105BOptions,
): Promise<Sarvam105BResult> {
  const apiKey = getSarvamApiKey();
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
  );

  try {
    const response = await fetch(SARVAM_CHAT_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        model: options.model ?? DEFAULT_MODEL,
        messages: options.messages,
        temperature: options.temperature ?? 0.2,
        max_tokens: options.maxTokens ?? 1500,
        stream: false,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new SarvamApiError(
        `Sarvam 105B request failed with status ${response.status}.`,
        response.status >= 500 ? 502 : response.status,
      );
    }

    const data = (await response.json()) as SarvamChatResponse;
    const content = data.choices?.[0]?.message?.content?.trim();

    if (!content) {
      throw new SarvamApiError("Sarvam 105B returned an empty response.", 502);
    }

    return {
      content,
      model: data.model ?? options.model ?? DEFAULT_MODEL,
    };
  } catch (error) {
    if (error instanceof SarvamApiError) {
      throw error;
    }

    if (error instanceof Error && error.name === "AbortError") {
      throw new SarvamApiError("Sarvam 105B request timed out.", 504);
    }

    throw new SarvamApiError("Unable to reach Sarvam 105B service.", 502);
  } finally {
    clearTimeout(timer);
  }
}
