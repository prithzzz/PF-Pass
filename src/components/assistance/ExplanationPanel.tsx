"use client";

import { useCallback, useEffect, useState } from "react";
import type { ExplainResponse, SupportedLanguage } from "@/lib/ai/types";
import type { VerificationFlag, VerificationLevel } from "@/types";
import { AudioPlayer } from "./AudioPlayer";
import { CorrectionLetter } from "./CorrectionLetter";
import { LanguageSelector } from "./LanguageSelector";
// import { SaarasInput, MayuraTranslator } from "./SarvamExtras";
import { SarvamExtras } from "./SarvamExtras";

interface ExplanationPanelProps {
  flags: VerificationFlag[];
  initialLanguage?: SupportedLanguage;
  autoFetch?: boolean;
}

const LEVEL_STYLES: Record<
  VerificationLevel,
  { badge: string; cardBorder: string; dot: string; label: string }
> = {
  red: {
    badge: "border-rose-500/35 bg-rose-500/15 text-rose-300",
    cardBorder: "border-rose-500/25",
    dot: "bg-rose-400",
    label: "Mismatch",
  },
  amber: {
    badge: "border-amber-500/35 bg-amber-500/15 text-amber-300",
    cardBorder: "border-amber-500/25",
    dot: "bg-amber-400",
    label: "Needs Review",
  },
  green: {
    badge: "border-emerald-500/35 bg-emerald-500/15 text-emerald-300",
    cardBorder: "border-teal-500/25",
    dot: "bg-emerald-400",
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

  const redCount = flags.filter((flag) => flag.level === "red").length;
  const amberCount = flags.filter((flag) => flag.level === "amber").length;
  const greenCount = flags.filter((flag) => flag.level === "green").length;
  const hasActionableFlags = redCount > 0 || amberCount > 0;

  return (
    <section
      aria-label="AI Explanation and Voice Assistance"
      className="space-y-6"
    >
      {/* <SaarasInput />
      {data && !loading && (
        <MayuraTranslator
          text={data.summary}
          sourceLanguage={language}
        />
      )} */}

      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
            <svg
              aria-hidden="true"
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            AI Guidance &amp; Voice Output
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white">
            Understand &amp; Fix Your Claim Issues
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
            Clear explanations generated by Sarvam 105B with multilingual audio
            via Sarvam Bulbul. Bank account and Aadhaar numbers stay masked.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="min-w-[74px] rounded-xl border border-emerald-500/30 bg-emerald-500/12 px-3.5 py-2 text-center">
            <p className="text-lg font-bold leading-none text-emerald-300">
              {greenCount}
            </p>
            <p className="mt-1 text-[11px] font-medium text-emerald-200/80">
              Matched
            </p>
          </div>
          <div className="min-w-[74px] rounded-xl border border-amber-500/30 bg-amber-500/12 px-3.5 py-2 text-center">
            <p className="text-lg font-bold leading-none text-amber-300">
              {amberCount}
            </p>
            <p className="mt-1 text-[11px] font-medium text-amber-200/80">
              Review
            </p>
          </div>
          <div className="min-w-[74px] rounded-xl border border-rose-500/30 bg-rose-500/12 px-3.5 py-2 text-center">
            <p className="text-lg font-bold leading-none text-rose-300">
              {redCount}
            </p>
            <p className="mt-1 text-[11px] font-medium text-rose-200/80">
              Mismatch
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-500/20 bg-[#0b1626]/90 p-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          <span className="text-xs font-medium text-slate-300">
            Select your preferred explanation and audio language
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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
              className="rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Explaining..." : "Explain"}
            </button>
          )}
        </div>
      </div>

      {flags.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-[#0b1626]/70 p-8 text-center text-sm text-slate-400">
          Run document verification first to generate explanations and corrective steps.
        </div>
      )}

      {loading && (
        <div className="flex items-center gap-3 rounded-2xl border border-teal-500/20 bg-[#0b1626]/90 p-5 text-sm text-slate-300">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-teal-400/30 border-t-teal-400" />
          Generating explanations in your selected language...
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300"
        >
          {error}
        </div>
      )}

      {data && !loading && (
        <>
          <div className="space-y-4 rounded-2xl border border-teal-500/25 bg-gradient-to-br from-[#0d1e32]/95 to-[#0a1829]/95 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-300">
                  Summary
                </p>
                <p className="text-base font-medium leading-relaxed text-white">
                  {data.summary}
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-teal-400/30 bg-teal-500/15 px-3 py-1 text-[11px] font-semibold text-teal-200">
                {data.source === "sarvam-105b" ? "Sarvam 105B" : "Safe fallback"}
              </span>
            </div>

            <div className="h-1 w-full overflow-hidden rounded-full bg-slate-800">
              <div className="h-full w-full bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 opacity-80" />
            </div>

            <AudioPlayer text={data.spokenSummary} language={language} />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {data.items.map((item) => {
              const style = LEVEL_STYLES[item.level];
              return (
                <article
                  key={`${item.check}-${item.level}`}
                  className={`flex flex-col gap-3 rounded-2xl border bg-[#0b1626]/90 p-5 ${style.cardBorder}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-base font-semibold text-white">
                      {item.title}
                    </h3>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style.badge}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                      {style.label}
                    </span>
                  </div>

                  <div className="rounded-xl border border-slate-700/50 bg-[#132033]/70 p-3.5">
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Explanation
                    </p>
                    <p className="text-sm leading-relaxed text-slate-200">
                      {item.explanation}
                    </p>
                  </div>

                  {item.fixSteps.length > 0 && (
                    <div className="rounded-xl border border-slate-700/50 bg-[#132033]/70 p-3.5">
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-teal-300">
                        Recommended Steps
                      </p>
                      <ol className="space-y-1.5 text-sm text-slate-200">
                        {item.fixSteps.map((step, index) => (
                          <li key={index} className="flex gap-2">
                            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-teal-500/15 text-[11px] font-semibold text-teal-300">
                              {index + 1}
                            </span>
                            <span className="leading-relaxed">{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* Saaras + 105B + Mayura integration */}
          <SarvamExtras flags={flags} />

          {hasActionableFlags && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setShowLetter((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-xl border border-teal-400/35 bg-[#0f1f33] px-4 py-2.5 text-xs font-semibold text-teal-200 transition hover:border-teal-400/60 hover:bg-[#142842]"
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

          <p className="border-t border-slate-800/80 pt-4 text-xs leading-relaxed text-slate-500">
            {data.disclaimer}
          </p>
        </>
      )}
    </section>
  );
}
