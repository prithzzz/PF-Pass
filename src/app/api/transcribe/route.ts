import { NextResponse } from "next/server";
import { getSarvamApiKey } from "@/lib/ai/sarvam-105b";

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please upload an audio file." },
        { status: 400 }
      );
    }

    if (!file.type.startsWith("audio/") || file.size > 8 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Upload a valid audio file under 8 MB." },
        { status: 400 }
      );
    }

    const sarvamForm = new FormData();
    sarvamForm.append("file", file, file.name || "recording.webm");
    sarvamForm.append("model", "saaras:v4");
    sarvamForm.append("mode", "transcribe");

    const response = await fetch(
      "https://api.sarvam.ai/speech-to-text",
      {
        method: "POST",
        headers: {
          "api-subscription-key": getSarvamApiKey(),
        },
        body: sarvamForm,
        signal: AbortSignal.timeout(30000),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: "Saaras could not transcribe this recording." },
        { status: response.status }
      );
    }

    return NextResponse.json({
      transcript: result.transcript,
      language: result.language_code,
    });
  } catch {
    return NextResponse.json(
      { error: "Audio transcription failed." },
      { status: 502 }
    );
  }
}
