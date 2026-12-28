"use client";

import { useState } from "react";
import type { VerificationFlag } from "@/types";
import {
  LANGUAGE_OPTIONS,
  type SupportedLanguage,
} from "@/lib/ai/types";
import { AudioPlayer } from "./AudioPlayer";

interface Props {
  flags: VerificationFlag[];
}

export function SarvamExtras({ flags }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [transcript, setTranscript] = useState("");
  const [transcribing, setTranscribing] = useState(false);
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");

  const [sourceLanguage, setSourceLanguage] =
    useState<SupportedLanguage>("en-IN");
  const [targetLanguage, setTargetLanguage] =
    useState<SupportedLanguage>("kn-IN");

  const [translated, setTranslated] = useState("");
  const [translating, setTranslating] = useState(false);

  async function transcribeAudio() {
    if (!file) return;

    setTranscribing(true);
    setError("");
    setTranscript("");
    setAnswer("");
    setTranslated("");

    try {
      const form = new FormData();
      form.append("file", file);

      const response = await fetch("/api/transcribe", {
        method: "POST",
        body: form,
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setTranscript(data.transcript ?? "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transcription failed.");
    } finally {
      setTranscribing(false);
    }
  }

  async function askPFPass() {
    if (!transcript.trim()) return;

    setAsking(true);
    setError("");
    setAnswer("");
    setTranslated("");

    try {
      const response = await fetch("/api/voice-assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: transcript,
          flags,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setAnswer(data.answer);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to answer.");
    } finally {
      setAsking(false);
    }
  }

  async function translateAnswer() {
    if (!answer.trim()) return;

    setTranslating(true);
    setError("");
    setTranslated("");

    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: answer,
          sourceLanguage,
          targetLanguage,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setTranslated(data.translatedText);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Translation failed.");
    } finally {
      setTranslating(false);
    }
  }

  return (
    <section className="space-y-5 rounded-2xl border border-teal-500/25 bg-[#0b1626]/90 p-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
          Sarvam Voice & Translation
        </p>
        <h3 className="mt-1 text-xl font-bold text-white">
          Ask PF Pass in your language
        </h3>
        <p className="mt-1 text-sm text-slate-400">
          Speak your question, get an AI answer based on your verification
          results, and translate it into your preferred language.
        </p>
      </div>

      {/* SAARAS */}
      <div className="space-y-3 rounded-xl border border-slate-700 p-4">
        <h4 className="font-semibold text-white">1. Saaras — Voice input</h4>

        <input
          type="file"
          accept="audio/*"
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            setTranscript("");
            setAnswer("");
            setTranslated("");
            setError("");
          }}
          className="block w-full text-sm text-slate-300"
        />

        <p className="text-xs text-slate-500">
          Upload a recording up to 30 seconds. Supported audio formats include
          WAV, MP3, M4A and WebM.
        </p>

        <button
          type="button"
          onClick={transcribeAudio}
          disabled={!file || transcribing}
          className="rounded-lg bg-teal-400 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50"
        >
          {transcribing ? "Transcribing..." : "Transcribe with Saaras"}
        </button>

        {transcript && (
          <div className="space-y-2">
            <label className="text-xs text-slate-400">
              Recognised speech — edit if needed
            </label>
            <textarea
              value={transcript}
              onChange={(event) => setTranscript(event.target.value)}
              rows={3}
              className="w-full rounded-lg border border-slate-700 bg-[#07101c] p-3 text-sm text-white"
            />

            <button
              type="button"
              onClick={askPFPass}
              disabled={asking || !transcript.trim()}
              className="rounded-lg bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50"
            >
              {asking ? "Getting answer..." : "Ask PF Pass"}
            </button>
          </div>
        )}
      </div>

      {/* 105B ANSWER */}
      {answer && (
        <div className="space-y-2 rounded-xl border border-slate-700 p-4">
          <h4 className="font-semibold text-white">
            2. Sarvam 105B — Answer
          </h4>
          <p className="text-sm leading-relaxed text-slate-200">
            {answer}
          </p>
        </div>
      )}

      {/* MAYURA */}
      {answer && (
        <div className="space-y-3 rounded-xl border border-slate-700 p-4">
          <h4 className="font-semibold text-white">
            3. Mayura — Translate answer
          </h4>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs text-slate-400">
                Translate from
              </label>
              <select
                value={sourceLanguage}
                onChange={(event) => {
                  setSourceLanguage(
                    event.target.value as SupportedLanguage
                  );
                  setTranslated("");
                }}
                className="w-full rounded-lg border border-slate-700 bg-[#07101c] p-2 text-sm text-white"
              >
                {LANGUAGE_OPTIONS.map((language) => (
                  <option key={language.code} value={language.code}>
                    {language.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-slate-400">
                Translate to
              </label>
              <select
                value={targetLanguage}
                onChange={(event) => {
                  setTargetLanguage(
                    event.target.value as SupportedLanguage
                  );
                  setTranslated("");
                }}
                className="w-full rounded-lg border border-slate-700 bg-[#07101c] p-2 text-sm text-white"
              >
                {LANGUAGE_OPTIONS.map((language) => (
                  <option key={language.code} value={language.code}>
                    {language.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={translateAnswer}
            disabled={translating || answer.length > 1000}
            className="rounded-lg bg-teal-400 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50"
          >
            {translating ? "Translating..." : "Translate with Mayura"}
          </button>

          {answer.length > 1000 && (
            <p className="text-xs text-amber-300">
              This answer exceeds Mayura 1000-character request limit.
            </p>
          )}

          {translated && (
            <div className="space-y-3 rounded-lg bg-[#07101c] p-3">
              <p className="text-xs font-semibold text-teal-300">
                Translated answer
              </p>
              <p className="text-sm leading-relaxed text-white">
                {translated}
              </p>
              <AudioPlayer
                text={translated}
                language={targetLanguage}
                label="Listen to translated answer"
              />
            </div>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-rose-300">
          {error}
        </p>
      )}
    </section>
  );
}
