"use client";

import type { DocumentType, ExtractedDocument } from "@/types";
import {
  DOCUMENT_EXPECTED_FIELDS,
  DOCUMENT_TYPE_LABELS,
  FIELD_LABELS,
  type ExtractableFieldKey,
} from "@/lib/extraction/extraction-utils";
import { maskAccountNumber } from "@/lib/utils/masking";
import { ExtractionStatus } from "./ExtractionStatus";

interface ExtractedDetailsProps {
  docs: ExtractedDocument[];
  errorsByType?: Partial<Record<DocumentType, { message: string; details?: string }>>;
  onRetry?: (docType: DocumentType) => void;
}

const RESULT_BORDER_GRADIENT: Record<ExtractedDocument["extractionStatus"], string> = {
  success: "from-emerald-400/45 via-teal-400/25 to-white/[0.07]",
  partial: "from-amber-400/45 via-amber-500/20 to-white/[0.07]",
  failed: "from-rose-500/45 via-rose-400/20 to-white/[0.07]",
};

function formatFieldValue(
  field: ExtractableFieldKey,
  value: string | null,
): { display: string; isMissing: boolean; isMasked: boolean } {
  if (value === null || value === "") {
    return { display: "Not found", isMissing: true, isMasked: false };
  }

  if (field === "account") {
    return {
      display: maskAccountNumber(value) ?? "Not found",
      isMissing: false,
      isMasked: true,
    };
  }

  return { display: value, isMissing: false, isMasked: false };
}

export function ExtractedDetails({
  docs,
  errorsByType = {},
  onRetry,
}: ExtractedDetailsProps) {
  if (docs.length === 0) {
    return null;
  }

  const successCount = docs.filter((d) => d.extractionStatus === "success").length;
  const partialCount = docs.filter((d) => d.extractionStatus === "partial").length;
  const failedCount = docs.filter((d) => d.extractionStatus === "failed").length;

  return (
    <div className="rounded-3xl bg-gradient-to-br from-violet-400/35 via-indigo-400/20 to-teal-400/30 p-[1px] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)]">
      <section
        aria-label="Extracted document details review"
        className="space-y-6 rounded-[23px] bg-[#0a1020]/95 p-5 backdrop-blur-xl sm:p-7 lg:p-8"
      >
        <div className="flex flex-col gap-5 border-b border-white/[0.08] pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-300">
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
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
              Extraction Output
            </div>
            <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-white sm:text-[24px]">
              Review Extracted Information
            </h2>
            <p className="max-w-2xl text-[15px] leading-relaxed text-slate-300/85">
              Carefully review the normalized fields read by Sarvam Document AI.
              Bank account numbers are masked everywhere on screen, and original text casing is preserved for cross-document verification.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:flex sm:shrink-0 sm:items-center sm:gap-3">
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-2 text-center sm:min-w-[88px]">
              <p className="font-mono text-lg font-semibold leading-none text-emerald-200">
                {successCount}
              </p>
              <p className="mt-1 text-[11px] font-medium text-emerald-300/85">
                Complete
              </p>
            </div>
            <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-3.5 py-2 text-center sm:min-w-[88px]">
              <p className="font-mono text-lg font-semibold leading-none text-amber-200">
                {partialCount}
              </p>
              <p className="mt-1 text-[11px] font-medium text-amber-300/85">
                Partial
              </p>
            </div>
            <div className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2 text-center sm:min-w-[88px]">
              <p className="font-mono text-lg font-semibold leading-none text-rose-200">
                {failedCount}
              </p>
              <p className="mt-1 text-[11px] font-medium text-rose-300/85">
                Failed
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {docs.map((doc) => {
            const expectedFields = DOCUMENT_EXPECTED_FIELDS[doc.type];
            const errorInfo = errorsByType[doc.type];

            return (
              <div
                key={doc.type}
                className={`rounded-2xl bg-gradient-to-br p-[1px] ${RESULT_BORDER_GRADIENT[doc.extractionStatus]}`}
              >
                <article className="flex h-full min-w-0 flex-col rounded-[15px] bg-[#0e1629]/95 p-5 sm:p-6">
                  <div className="space-y-3 border-b border-white/[0.08] pb-4">
                    <h3 className="text-[19px] font-semibold tracking-[-0.015em] text-white sm:text-[20px]">
                      {DOCUMENT_TYPE_LABELS[doc.type]}
                    </h3>
                    <ExtractionStatus
                      status={doc.extractionStatus}
                      confidence={doc.confidence}
                      showConfidenceBar
                      errorMessage={errorInfo?.message}
                      errorDetails={errorInfo?.details}
                      onRetry={
                        doc.extractionStatus === "failed" && onRetry
                          ? () => onRetry(doc.type)
                          : undefined
                      }
                    />
                  </div>

                  <dl className="mt-4 space-y-2.5">
                    {expectedFields.map((field) => {
                      const formatted = formatFieldValue(field, doc[field]);
                      return (
                        <div
                          key={field}
                          className={`rounded-xl border px-4 py-3 ${
                            formatted.isMissing
                              ? "border-dashed border-amber-400/30 bg-amber-500/[0.06]"
                              : "border-white/[0.07] bg-white/[0.03]"
                          }`}
                        >
                          <dt className="flex items-center justify-between gap-2 text-[12px] font-medium uppercase tracking-wider text-slate-400">
                            <span>{FIELD_LABELS[field]}</span>
                            {formatted.isMasked ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-cyan-200">
                                <svg
                                  aria-hidden="true"
                                  className="h-2.5 w-2.5"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <rect x="3" y="11" width="18" height="11" rx="2" />
                                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                </svg>
                                Masked
                              </span>
                            ) : null}
                            {formatted.isMissing ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-amber-200">
                                Missing
                              </span>
                            ) : null}
                          </dt>

                          <dd
                            className={`mt-1.5 break-words ${
                              formatted.isMissing
                                ? "text-[15px] font-medium italic text-amber-200/90"
                                : formatted.isMasked
                                  ? "font-mono text-[17px] font-semibold tracking-wider text-cyan-100 sm:text-[18px]"
                                  : "text-[17px] font-semibold leading-snug text-white sm:text-[18px]"
                            }`}
                          >
                            {formatted.display}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>

                  {doc.type === "uan" &&
                  doc.extractionStatus !== "failed" &&
                  doc.doe === null ? (
                    <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-400/25 bg-amber-500/[0.08] px-3.5 py-2.5 text-[13px] leading-relaxed text-amber-100">
                      <svg
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                        <path d="M12 9v4" />
                        <path d="M12 17h.01" />
                      </svg>
                      <span>
                        Date of exit was not found on the UAN profile. It will be flagged for review during verification rather than treated as a mismatch.
                      </span>
                    </div>
                  ) : null}

                  {doc.type === "bank" &&
                  doc.extractionStatus !== "failed" &&
                  doc.name === null ? (
                    <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-400/25 bg-amber-500/[0.08] px-3.5 py-2.5 text-[13px] leading-relaxed text-amber-100">
                      <svg
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                        <path d="M12 9v4" />
                        <path d="M12 17h.01" />
                      </svg>
                      <span>
                        No printed account holder name was detected on the bank document.
                      </span>
                    </div>
                  ) : null}
                </article>
              </div>
            );
          })}
        </div>

        <p className="border-t border-white/[0.07] pt-4 text-[13px] leading-relaxed text-slate-400">
          Note: Extraction confidence measures OCR and field-read certainty from Sarvam Document AI — not EPFO claim approval status. Cross-document verification is performed by Module B.
        </p>
      </section>
    </div>
  );
}
