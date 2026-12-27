"use client";

import { useEffect, useRef, useState } from "react";
import type { SpeakResponse, SupportedLanguage } from "@/lib/ai/types";

interface AudioPlayerProps {
  text: string;
  language: SupportedLanguage;
  label?: string;
}

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

export function AudioPlayer({
  text,
  language,
  label = "Listen to summary",
}: AudioPlayerProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [truncated, setTruncated] = useState(false);
  const [generatedFor, setGeneratedFor] = useState<string | null>(null);
  const activeUrlRef = useRef<string | null>(null);
  const requestIdRef = useRef(0);

  const cacheKey = `${language}::${text.trim()}`;
  const isCurrent = generatedFor === cacheKey;
  const visibleAudioUrl = isCurrent ? audioUrl : null;
  const visibleTruncated = isCurrent ? truncated : false;
  const visibleError = isCurrent ? error : null;

  const revokeActiveUrl = () => {
    if (activeUrlRef.current) {
      URL.revokeObjectURL(activeUrlRef.current);
      activeUrlRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      revokeActiveUrl();
    };
  }, []);

  // Revoke any stale object URL when text or language changes.
  useEffect(() => {
    if (generatedFor && generatedFor !== cacheKey) {
      requestIdRef.current += 1;
      revokeActiveUrl();
    }
  }, [cacheKey, generatedFor]);

  const handleGenerate = async () => {
    if (!text.trim()) {
      setError("No explanation text is available to read aloud.");
      setGeneratedFor(cacheKey);
      return;
    }

    const currentRequestId = requestIdRef.current + 1;
    requestIdRef.current = currentRequestId;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: text.trim(),
          language,
        }),
      });

      const payload = (await response.json()) as Partial<SpeakResponse> & {
        error?: string;
      };

      if (requestIdRef.current !== currentRequestId) {
        return;
      }

      if (!response.ok || !payload.audioBase64) {
        setError(payload.error ?? "Unable to generate voice output right now.");
        setGeneratedFor(cacheKey);
        return;
      }

      revokeActiveUrl();
      const url = base64ToBlobUrl(
        payload.audioBase64,
        payload.mimeType ?? "audio/wav",
      );
      activeUrlRef.current = url;
      setAudioUrl(url);
      setTruncated(Boolean(payload.truncated));
      setGeneratedFor(cacheKey);
    } catch {
      if (requestIdRef.current === currentRequestId) {
        setError("Network error while generating voice output.");
        setGeneratedFor(cacheKey);
      }
    } finally {
      if (requestIdRef.current === currentRequestId) {
        setLoading(false);
      }
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-700/60 bg-[#0d192a]/90 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-teal-400/30 bg-teal-500/15 text-teal-300">
            <svg
              aria-hidden="true"
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11 5L6 9H2v6h4l5 4V5zm4.54 3.46a5 5 0 010 7.07m2.83-9.9a9 9 0 010 12.73"
              />
            </svg>
          </span>
          <div>
            <p className="text-xs font-semibold text-slate-100">
              Voice Assistance
            </p>
            <p className="text-[11px] text-slate-400">
              Powered by Sarvam Bulbul
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGenerate}
          disabled={loading || !text.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-sm shadow-teal-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading
            ? "Generating audio..."
            : visibleAudioUrl
              ? "Regenerate"
              : label}
        </button>
      </div>

      {visibleError && (
        <p
          className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
          role="alert"
        >
          {visibleError}
        </p>
      )}

      {visibleTruncated && (
        <p className="text-xs text-amber-300">
          Audio was shortened to fit the voice synthesis character limit.
        </p>
      )}

      {visibleAudioUrl && (
        <audio
          controls
          src={visibleAudioUrl}
          className="h-10 w-full rounded-lg [color-scheme:dark]"
          autoPlay
        >
          Your browser does not support audio playback.
        </audio>
      )}
    </div>
  );
}
