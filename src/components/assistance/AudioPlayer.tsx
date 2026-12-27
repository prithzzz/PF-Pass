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
    <div className="flex flex-col gap-2 rounded-xl border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-900/60">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
          Voice Assistance (Sarvam Bulbul)
        </span>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={loading || !text.trim()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Generating audio..." : visibleAudioUrl ? "Regenerate" : label}
        </button>
      </div>

      {visibleError && (
        <p className="text-xs text-red-600 dark:text-red-400" role="alert">
          {visibleError}
        </p>
      )}

      {visibleTruncated && (
        <p className="text-xs text-amber-700 dark:text-amber-400">
          Audio was shortened to fit the voice synthesis character limit.
        </p>
      )}

      {visibleAudioUrl && (
        <audio controls src={visibleAudioUrl} className="w-full" autoPlay>
          Your browser does not support audio playback.
        </audio>
      )}
    </div>
  );
}
