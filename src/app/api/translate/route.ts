import { NextResponse } from "next/server";
import { getSarvamApiKey } from "@/lib/ai/sarvam-105b";
import { isSupportedLanguage } from "@/lib/ai/types";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { text, sourceLanguage, targetLanguage } = body;

    if (
      typeof text !== "string" ||
      !text.trim() ||
      text.length > 1000
    ) {
      return NextResponse.json(
        { error: "Text must be between 1 and 1000 characters." },
        { status: 400 }
      );
    }

    if (
      !isSupportedLanguage(sourceLanguage) ||
      !isSupportedLanguage(targetLanguage)
    ) {
      return NextResponse.json(
        { error: "Please select valid source and target languages." },
        { status: 400 }
      );
    }

    if (sourceLanguage === targetLanguage) {
      return NextResponse.json({ translatedText: text });
    }

    const response = await fetch("https://api.sarvam.ai/translate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": getSarvamApiKey(),
      },
      body: JSON.stringify({
        input: text,
        source_language_code: sourceLanguage,
        target_language_code: targetLanguage,
        model: "mayura:v1",
        mode: "formal",
      }),
      signal: AbortSignal.timeout(30000),
    });

    const result = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: result.error?.message ?? "Mayura translation failed." },
        { status: response.status }
      );
    }

    return NextResponse.json({
      translatedText: result.translated_text,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to translate text." },
      { status: 502 }
    );
  }
}
