"use client";

import { useCallback, useEffect, useState } from "react";
import type { ExplainResponse, SupportedLanguage } from "@/lib/ai/types";
import type { VerificationFlag, VerificationLevel } from "@/types";
import { AudioPlayer } from "./AudioPlayer";
import { CorrectionLetter } from "./CorrectionLetter";
import { LanguageSelector } from "./LanguageSelector";

interface ExplanationPanelProps {
  flags: VerificationFlag[];
  initialLanguage?: SupportedLanguage;
  autoFetch?: boolean;
}

const LEVEL_STYLES: Record<VerificationLevel, { badge: string; label: string }> = {
  red: {
    badge: "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300",
    label: "Mismatch",
  },
  amber: {
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    label: "Needs Review",
  },
  green: {
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    label: "Matched",
  },
};

export function ExplanationPanel({
  flags,
  initialLanguage = "en-IN",
  autoFetch = true,
}: ExplanationPanelProps) {
  const [language, setLanguage] = useState<SupportedLanguage>(initialLanguage);
  const [data, setData] = useState<ExplainResponse | null>(null);
  const [loading, setLoading] = useState(autoFetch && flags.length > 0);
  const [error, setError] = useState<string | null>(null);
  const [showLetter, setShowLetter] = useState(false);

  const fetchExplanations = useCallback(
    async (targetLanguage: SupportedLanguage, signal?: AbortSignal) => {
      if (flags.length === 0) {
        setData(null);
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/explain", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            flags,
            language: targetLanguage,
          }),
          signal,
        });

        const payload = (await response.json()) as Partial<ExplainResponse> & {
          error?: string;
        };

        if (!response.ok || !Array.isArray(payload.items)) {
          setError(payload.error ?? "Unable to generate AI explanations.");
          return;
        }

        setData(payload as ExplainResponse);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
        setError("Network error while generating explanations.");
      } finally {
        setLoading(false);
      }
    },
    [flags],
  );

  useEffect(() => {
    if (!autoFetch || flags.length === 0) {
      return;
    }

    const controller = new AbortController();
    let active = true;

    const run = async () => {
      try {
        const response = await fetch("/api/explain", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            flags,
            language,
          }),
          signal: controller.signal,
        });

        const payload = (await response.json()) as Partial<ExplainResponse> & {
          error?: string;
        };

        if (!active) {
          return;
        }

        if (!response.ok || !Array.isArray(payload.items)) {
          setError(payload.error ?? "Unable to generate AI explanations.");
          setLoading(false);
          return;
        }

        setData(payload as ExplainResponse);
        setError(null);
        setLoading(false);
      } catch (err) {
        if (!active || (err instanceof Error && err.name === "AbortError")) {
          return;
        }
        setError("Network error while generating explanations.");
        setLoading(false);
      }
    };

    void run();

    return () => {
      active = false;
      controller.abort();
    };
  }, [autoFetch, language, flags]);

  const handleLanguageChange = (nextLanguage: SupportedLanguage) => {
    setLanguage(nextLanguage);
    if (autoFetch && flags.length > 0) {
      setLoading(true);
      setError(null);
    }
  };

  const hasActionableFlags = flags.some(
    (flag) => flag.level === "red" || flag.level === "amber",
  );

  return (
    <section
      aria-label="AI Explanation and Voice Assistance"
      className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-neutral-950"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            AI Guidance &amp; Voice Assistance
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Simple explanations grounded in verified document checks (Sarvam 105B &amp; Bulbul).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <LanguageSelector
            value={language}
            onChange={handleLanguageChange}
            disabled={loading}
          />
          {!autoFetch && (
            <button
              type="button"
              onClick={() => void fetchExplanations(language)}
              disabled={loading || flags.length === 0}
              className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Explaining..." : "Explain"}
            </button>
          )}
        </div>
      </div>

      {flags.length === 0 && (
        <p className="rounded-xl border border-dashed border-neutral-300 p-4 text-sm text-neutral-600 dark:border-neutral-700 dark:text-neutral-400">
          Run document verification first to generate explanations and corrective steps.
        </p>
      )}

      {loading && (
        <div className="rounded-xl bg-neutral-50 p-4 text-sm text-neutral-600 dark:bg-neutral-900 dark:text-neutral-300">
          Generating explanations in your selected language...
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {data && !loading && (
        <>
          <div className="space-y-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/25">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                {data.summary}
              </p>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-neutral-600 ring-1 ring-neutral-200 dark:bg-neutral-900 dark:text-neutral-300 dark:ring-neutral-700">
                {data.source === "sarvam-105b" ? "Sarvam 105B" : "Safe fallback"}
              </span>
            </div>

            <AudioPlayer text={data.spokenSummary} language={language} />
          </div>

          <div className="space-y-3">
            {data.items.map((item) => {
              const style = LEVEL_STYLES[item.level];
              return (
                <article
                  key={`${item.check}-${item.level}`}
                  className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      {item.title}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.badge}`}
                    >
                      {style.label}
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                    {item.explanation}
                  </p>

                  {item.fixSteps.length > 0 && (
                    <div className="mt-3">
                      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                        Recommended steps
                      </p>
                      <ol className="list-inside list-decimal space-y-1 text-sm text-neutral-700 dark:text-neutral-300">
                        {item.fixSteps.map((step, index) => (
                          <li key={index}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {hasActionableFlags && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setShowLetter((prev) => !prev)}
                className="rounded-lg border border-neutral-300 px-3.5 py-2 text-xs font-semibold text-neutral-800 transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900"
              >
                {showLetter
                  ? "Hide Correction Letter Draft"
                  : "Preview & Download Correction Letter"}
              </button>

              {showLetter && (
                <CorrectionLetter
                  flags={flags}
                  items={data.items}
                  language={language}
                />
              )}
            </div>
          )}

          <p className="border-t border-neutral-200 pt-3 text-xs text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
            {data.disclaimer}
          </p>
        </>
      )}
    </section>
  );
}
