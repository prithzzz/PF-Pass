"use client";

import { useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from "react";
import type { DocumentType } from "@/types";
import {
  ACCEPT_ATTRIBUTE,
  DOCUMENT_TYPE_DESCRIPTIONS,
  DOCUMENT_TYPE_LABELS,
} from "@/lib/extraction/extraction-utils";
import { validateUploadedFile } from "@/lib/extraction/validate-document";
import { DocumentPreview } from "./DocumentPreview";
import { ExtractionStatus, type UploadUiStatus } from "./ExtractionStatus";

interface DocumentCardProps {
  docType: DocumentType;
  file: File | null;
  status: UploadUiStatus;
  confidence?: number | null;
  errorMessage?: string | null;
  errorDetails?: string | null;
  disabled?: boolean;
  onFileSelect: (docType: DocumentType, file: File) => void;
  onFileRemove: (docType: DocumentType) => void;
  onRetry: (docType: DocumentType) => void;
}

const CARD_BORDER_GRADIENT: Record<UploadUiStatus, string> = {
  empty:
    "from-white/[0.13] via-indigo-400/[0.08] to-white/[0.04] hover:from-indigo-400/35 hover:via-violet-400/20 hover:to-teal-400/25",
  ready: "from-cyan-400/50 via-indigo-400/35 to-violet-500/25",
  uploading: "from-violet-400/60 via-indigo-400/50 to-cyan-400/45",
  processing: "from-violet-400/60 via-indigo-400/55 to-teal-400/45",
  success: "from-emerald-400/50 via-teal-400/30 to-white/[0.08]",
  partial: "from-amber-400/45 via-amber-500/22 to-white/[0.08]",
  failed: "from-rose-500/50 via-rose-400/25 to-white/[0.08]",
};

const ICON_STYLE_BY_TYPE: Record<DocumentType, { wrap: string; icon: ReactNode }> = {
  aadhaar: {
    wrap: "border-cyan-400/25 bg-cyan-500/12 text-cyan-200",
    icon: (
      <svg
        aria-hidden="true"
        className="h-5 w-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="9" cy="11" r="2" />
        <path d="M14 10h4" />
        <path d="M14 14h3" />
        <path d="M6.5 15.5c.6-1.1 1.5-1.5 2.5-1.5s1.9.4 2.5 1.5" />
      </svg>
    ),
  },
  pan: {
    wrap: "border-violet-400/25 bg-violet-500/12 text-violet-200",
    icon: (
      <svg
        aria-hidden="true"
        className="h-5 w-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M2 10h20" />
        <path d="M6 15h4" />
        <path d="M14 15h4" />
      </svg>
    ),
  },
  bank: {
    wrap: "border-teal-400/25 bg-teal-500/12 text-teal-200",
    icon: (
      <svg
        aria-hidden="true"
        className="h-5 w-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 21h18" />
        <path d="M3 10h18" />
        <path d="m5 6 7-3 7 3" />
        <path d="M6 10v8" />
        <path d="M10 10v8" />
        <path d="M14 10v8" />
        <path d="M18 10v8" />
      </svg>
    ),
  },
  uan: {
    wrap: "border-indigo-400/25 bg-indigo-500/12 text-indigo-200",
    icon: (
      <svg
        aria-hidden="true"
        className="h-5 w-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="2" y="7" width="20" height="14" rx="2" />
        <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
        <path d="M12 12v4" />
        <path d="M10 14h4" />
      </svg>
    ),
  },
};

export function DocumentCard({
  docType,
  file,
  status,
  confidence,
  errorMessage,
  errorDetails,
  disabled = false,
  onFileSelect,
  onFileRemove,
  onRetry,
}: DocumentCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const label = DOCUMENT_TYPE_LABELS[docType];
  const description = DOCUMENT_TYPE_DESCRIPTIONS[docType];
  const iconStyle = ICON_STYLE_BY_TYPE[docType];
  const isBusy = status === "uploading" || status === "processing";

  function handleIncomingFile(candidate: File | undefined | null) {
    if (!candidate) {
      return;
    }

    const validation = validateUploadedFile(candidate);
    if (!validation.ok) {
      setLocalError(
        validation.details
          ? `${validation.error} ${validation.details}`
          : validation.error,
      );
      return;
    }

    setLocalError(null);
    onFileSelect(docType, candidate);
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    handleIncomingFile(event.target.files?.[0]);
    event.target.value = "";
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!disabled && !isBusy) {
      setIsDragging(true);
    }
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (disabled || isBusy) {
      return;
    }
    handleIncomingFile(event.dataTransfer.files?.[0]);
  }

  function triggerFilePicker() {
    if (!disabled && !isBusy) {
      inputRef.current?.click();
    }
  }

  return (
    <div
      className={`rounded-2xl bg-gradient-to-br p-[1px] transition-all duration-300 ${CARD_BORDER_GRADIENT[status]}`}
    >
      <section
        aria-label={`${label} upload`}
        className="flex h-full min-w-0 flex-col rounded-[15px] bg-[#0c1324]/90 p-5 shadow-[0_14px_38px_-18px_rgba(0,0,0,0.75)] backdrop-blur-xl sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3.5">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${iconStyle.wrap}`}
            >
              {iconStyle.icon}
            </div>
            <div className="min-w-0">
              <h3 className="text-[19px] font-semibold leading-snug tracking-[-0.015em] text-white sm:text-[20px]">
                {label}
              </h3>
              <p className="mt-1 text-[14px] leading-relaxed text-slate-400 sm:text-[15px]">
                {description}
              </p>
            </div>
          </div>
          <ExtractionStatus status={status} compact />
        </div>

        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT_ATTRIBUTE}
          onChange={handleInputChange}
          disabled={disabled || isBusy}
          className="sr-only"
          aria-label={`Choose file for ${label}`}
        />

        <div className="mt-5 flex-1">
          {file ? (
            <div className="space-y-3.5">
              <DocumentPreview file={file} />

              {isBusy ? (
                <div className="space-y-2 rounded-xl border border-indigo-400/25 bg-indigo-500/[0.08] px-3.5 py-2.5">
                  <div className="flex items-center justify-between text-xs font-medium text-indigo-200">
                    <span>
                      {status === "uploading"
                        ? "Uploading document securely…"
                        : "Analyzing fields with Sarvam Document AI…"}
                    </span>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <div className="h-full w-2/3 animate-pulse rounded-full bg-gradient-to-r from-violet-500 via-indigo-400 to-teal-300" />
                  </div>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={triggerFilePicker}
                  disabled={disabled || isBusy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.05] px-3.5 py-1.5 text-[13px] font-medium text-slate-200 transition hover:border-indigo-400/40 hover:bg-white/[0.09] focus:outline-none focus:ring-2 focus:ring-indigo-400/40 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <svg
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-slate-300"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  Replace file
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLocalError(null);
                    onFileRemove(docType);
                  }}
                  disabled={disabled || isBusy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-transparent px-3 py-1.5 text-[13px] font-medium text-rose-300 transition hover:border-rose-500/25 hover:bg-rose-500/10 focus:outline-none focus:ring-2 focus:ring-rose-400/40 disabled:cursor-not-allowed disabled:opacity-45"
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
                    <path d="M3 6h18" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <div
              role="button"
              tabIndex={disabled || isBusy ? -1 : 0}
              onClick={triggerFilePicker}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  triggerFilePicker();
                }
              }}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`group flex min-h-[144px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-5 py-6 text-center transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-teal-400/50 ${
                isDragging
                  ? "border-teal-400/70 bg-teal-500/[0.09] shadow-inner shadow-teal-500/10"
                  : "border-white/[0.16] bg-[#070c18]/60 hover:border-indigo-400/55 hover:bg-indigo-500/[0.05]"
              }`}
            >
              <div
                className={`mb-3 flex h-11 w-11 items-center justify-center rounded-xl border transition-all duration-200 ${
                  isDragging
                    ? "border-teal-400/45 bg-teal-500/15 text-teal-200"
                    : "border-white/[0.1] bg-white/[0.04] text-slate-300 group-hover:border-indigo-400/35 group-hover:bg-indigo-500/15 group-hover:text-indigo-200"
                }`}
              >
                <svg
                  aria-hidden="true"
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              </div>
              <p className="text-[15px] font-medium text-slate-100">
                Drop document here or{" "}
                <span className="text-teal-300 underline decoration-teal-400/50 underline-offset-4 transition group-hover:text-teal-200">
                  browse files
                </span>
              </p>
              <p className="mt-1.5 text-[13px] text-slate-400">
                PDF, PNG, JPG, TIFF, or DOCX · Max 10 MB
              </p>
            </div>
          )}
        </div>

        {localError ? (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-[13px] leading-relaxed text-rose-100"
          >
            {localError}
          </p>
        ) : null}

        {errorMessage || status === "success" || status === "partial" ? (
          <div className="mt-4 border-t border-white/[0.06] pt-4">
            <ExtractionStatus
              status={status}
              confidence={confidence}
              errorMessage={errorMessage}
              errorDetails={errorDetails}
              onRetry={
                status === "failed" && file ? () => onRetry(docType) : undefined
              }
            />
          </div>
        ) : null}
      </section>
    </div>
  );
}
