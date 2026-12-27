"use client";

import type { ExtractionStatus as ContractExtractionStatus } from "@/types";

export type UploadUiStatus =
  | "empty"
  | "ready"
  | "uploading"
  | "processing"
  | ContractExtractionStatus;

interface ExtractionStatusProps {
  status: UploadUiStatus;
  confidence?: number | null;
  errorMessage?: string | null;
  errorDetails?: string | null;
  onRetry?: () => void;
  compact?: boolean;
  showConfidenceBar?: boolean;
}

const STATUS_CONFIG: Record<
  UploadUiStatus,
  { label: string; badgeClass: string; dotClass: string; showSpinner?: boolean }
> = {
  empty: {
    label: "Not uploaded",
    badgeClass:
      "border-white/[0.1] bg-white/[0.04] text-slate-400",
    dotClass: "bg-slate-500",
  },
  ready: {
    label: "Ready",
    badgeClass:
      "border-cyan-400/30 bg-cyan-500/12 text-cyan-200",
    dotClass: "bg-cyan-300",
  },
  uploading: {
    label: "Uploading…",
    badgeClass:
      "border-violet-400/35 bg-violet-500/15 text-violet-200",
    dotClass: "bg-violet-300",
    showSpinner: true,
  },
  processing: {
    label: "Processing with AI…",
    badgeClass:
      "border-indigo-400/35 bg-indigo-500/15 text-indigo-200",
    dotClass: "bg-indigo-300",
    showSpinner: true,
  },
  success: {
    label: "Extracted",
    badgeClass:
      "border-emerald-400/35 bg-emerald-500/15 text-emerald-200 shadow-[0_0_16px_-8px_rgba(52,211,153,0.75)]",
    dotClass: "bg-emerald-400",
  },
  partial: {
    label: "Partial",
    badgeClass:
      "border-amber-400/35 bg-amber-500/15 text-amber-200",
    dotClass: "bg-amber-400",
  },
  failed: {
    label: "Failed",
    badgeClass:
      "border-rose-400/35 bg-rose-500/15 text-rose-200",
    dotClass: "bg-rose-400",
  },
};

function getConfidenceBarStyle(pct: number): {
  barClass: string;
  textClass: string;
  label: string;
} {
  if (pct >= 85) {
    return {
      barClass: "bg-gradient-to-r from-indigo-400 via-teal-400 to-emerald-300",
      textClass: "text-emerald-200",
      label: "High confidence",
    };
  }
  if (pct >= 65) {
    return {
      barClass: "bg-gradient-to-r from-violet-400 via-indigo-400 to-cyan-300",
      textClass: "text-cyan-200",
      label: "Good confidence",
    };
  }
  return {
    barClass: "bg-gradient-to-r from-amber-500 to-amber-300",
    textClass: "text-amber-200",
    label: "Review closely",
  };
}

export function ExtractionStatus({
  status,
  confidence,
  errorMessage,
  errorDetails,
  onRetry,
  compact = false,
  showConfidenceBar = false,
}: ExtractionStatusProps) {
  const config = STATUS_CONFIG[status];
  const confidencePct =
    typeof confidence === "number" && Number.isFinite(confidence)
      ? Math.max(0, Math.min(100, Math.round(confidence * 100)))
      : null;

  const canShowConfidence =
    confidencePct !== null && (status === "success" || status === "partial");
  const confidenceStyle = canShowConfidence
    ? getConfidenceBarStyle(confidencePct)
    : null;

  return (
    <div className={compact ? "inline-flex shrink-0 items-center gap-2" : "space-y-3"}>
      <div className="flex flex-wrap items-center gap-2.5">
        <span
          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium tracking-wide ${config.badgeClass}`}
        >
          {config.showSpinner ? (
            <svg
              aria-hidden="true"
              className="h-3 w-3 animate-spin"
              viewBox="0 0 24 24"
              fill="none"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="3"
              />
              <path
                className="opacity-90"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
              />
            </svg>
          ) : status === "success" ? (
            <svg
              aria-hidden="true"
              className="h-3 w-3 text-emerald-300"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
          ) : (
            <span
              className={`h-1.5 w-1.5 rounded-full ${config.dotClass}`}
              aria-hidden="true"
            />
          )}
          {config.label}
        </span>

        {canShowConfidence && !showConfidenceBar ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-300" aria-hidden="true" />
            {confidencePct}% confidence
          </span>
        ) : null}
      </div>

      {!compact && canShowConfidence && showConfidenceBar && confidenceStyle ? (
        <div className="space-y-1.5 rounded-xl border border-white/[0.06] bg-[#070c18]/75 px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-slate-300">
              AI Read Confidence ·{" "}
              <span className={confidenceStyle.textClass}>
                {confidenceStyle.label}
              </span>
            </span>
            <span className="font-mono text-sm font-semibold text-white">
              {confidencePct}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className={`h-full rounded-full transition-all duration-500 ${confidenceStyle.barClass}`}
              style={{ width: `${confidencePct}%` }}
              role="progressbar"
              aria-valuenow={confidencePct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Extraction confidence score"
            />
          </div>
        </div>
      ) : null}

      {!compact && errorMessage ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 text-[13px] text-rose-100"
        >
          <div className="flex items-start gap-2.5">
            <svg
              aria-hidden="true"
              className="mt-0.5 h-4 w-4 shrink-0 text-rose-300"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v4" />
              <path d="M12 16h.01" />
            </svg>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-rose-100">{errorMessage}</p>
              {errorDetails ? (
                <p className="mt-1 text-xs leading-relaxed text-rose-200/80">
                  {errorDetails}
                </p>
              ) : null}
              {onRetry ? (
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-rose-400/35 bg-rose-500/20 px-3 py-1.5 text-xs font-medium text-rose-100 transition hover:bg-rose-500/30 focus:outline-none focus:ring-2 focus:ring-rose-400/50"
                >
                  <svg
                    aria-hidden="true"
                    className="h-3.5 w-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                    <path d="M21 3v6h-6" />
                  </svg>
                  Retry extraction
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
