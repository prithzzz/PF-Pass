import { NextResponse } from "next/server";
import { callSarvam105B } from "@/lib/ai/sarvam-105b";
import type { VerificationFlag } from "@/types";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const question = body.question;
    const flags = body.flags;

    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.length > 1000
    ) {
      return NextResponse.json(
        { error: "Please provide a valid question." },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(flags) ||
      flags.length > 30 ||
      !flags.every(
        (flag: unknown) =>
          flag &&
          typeof flag === "object" &&
          typeof (flag as VerificationFlag).check === "string" &&
          ["red", "amber", "green"].includes(
            (flag as VerificationFlag).level
          )
      )
    ) {
      return NextResponse.json(
        { error: "Invalid verification context." },
        { status: 400 }
      );
    }

    // Only send verification labels and levels, not document values.
    const safeContext = flags.map((flag: VerificationFlag) => ({
      check: flag.check,
      level: flag.level,
      explanation: flag.explanation ?? "",
      fix: flag.fix ?? "",
    }));

    const result = await callSarvam105B({
      messages: [
        {
          role: "system",
          content:
            "You are PF Pass, an assistant that explains preliminary EPF document verification results. Answer in simple English. Use only the supplied verification context. Do not invent EPFO rules, guarantee claim approval, or claim to make official eligibility decisions. If the context does not answer the question, say so and recommend checking with EPFO.",
        },
        {
          role: "user",
          content: `Verified document checks:\n${JSON.stringify(safeContext)}\n\nUser question: ${question}`,
        },
      ],
      temperature: 0.2,
      maxTokens: 500,
    });

    return NextResponse.json({ answer: result.content });
  } catch {
    return NextResponse.json(
      { error: "Unable to generate an answer right now." },
      { status: 502 }
    );
  }
}
