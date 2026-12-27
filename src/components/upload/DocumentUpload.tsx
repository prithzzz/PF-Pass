"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type {
  DocumentType,
  ExtractedDocument,
  ExtractionResponse,
  VerificationResponse,
} from "@/types";
import {
  COMMON_EXTRACTION_LANGUAGES,
  DEFAULT_EXTRACTION_LANGUAGE,
  DOCUMENT_TYPES,
} from "@/lib/extraction/extraction-utils";
import { createFailedDocument } from "@/lib/extraction/normalize-data";
import { useVerification } from "@/components/verification/VerificationProvider";
import { DocumentCard } from "./DocumentCard";
import { ExtractedDetails } from "./ExtractedDetails";
import type { UploadUiStatus } from "./ExtractionStatus";

interface SlotState {
  file: File | null;
  status: UploadUiStatus;
  result: ExtractedDocument | null;
  errorMessage: string | null;
  errorDetails: string | null;
}

type SlotsRecord = Record<DocumentType, SlotState>;

function createInitialSlots(): SlotsRecord {
  const emptySlot = (): SlotState => ({
    file: null,
    status: "empty",
    result: null,
    errorMessage: null,
    errorDetails: null,
  });

  return {
    aadhaar: emptySlot(),
    pan: emptySlot(),
    bank: emptySlot(),
    uan: emptySlot(),
  };
}

interface ApiErrorPayload {
  error?: string;
  details?: string;
}

export function DocumentUpload() {
  const router = useRouter();
  const { setFlags } = useVerification();
  const [slots, setSlots] = useState<SlotsRecord>(createInitialSlots);
  const [language, setLanguage] = useState<string>(DEFAULT_EXTRACTION_LANGUAGE);
  const [isExtractingAll, setIsExtractingAll] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);

  const selectedTypes = DOCUMENT_TYPES.filter((type) => slots[type].file !== null);
  const canRunVerification =
    selectedTypes.length > 0 &&
    selectedTypes.every(
      (type) =>
        slots[type].status === "success" &&
        slots[type].result?.extractionStatus === "success",
    );

  function updateSlot(docType: DocumentType, patch: Partial<SlotState>) {
    setSlots((prev) => ({
      ...prev,
      [docType]: {
        ...prev[docType],
        ...patch,
      },
    }));
  }

  function handleFileSelect(docType: DocumentType, file: File) {
    setFlags(null);
    setVerificationError(null);
    updateSlot(docType, {
      file,
      status: "ready",
      result: null,
      errorMessage: null,
      errorDetails: null,
    });
  }

  function handleFileRemove(docType: DocumentType) {
    setFlags(null);
    setVerificationError(null);
    updateSlot(docType, {
      file: null,
      status: "empty",
      result: null,
      errorMessage: null,
      errorDetails: null,
    });
  }

  function handleResetAll() {
    setFlags(null);
    setVerificationError(null);
    setSlots(createInitialSlots());
  }

  async function extractSingleDocument(docType: DocumentType): Promise<void> {
    const file = slots[docType].file;
    if (!file) {
      return;
    }

    updateSlot(docType, {
      status: "uploading",
      errorMessage: null,
      errorDetails: null,
    });

    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", docType);
    formData.append("language", language);

    try {
      updateSlot(docType, { status: "processing" });

      const response = await fetch("/api/extract", {
        method: "POST",
        body: formData,
      });

      const body = (await response.json().catch(() => null)) as
        | (Partial<ExtractionResponse> & ApiErrorPayload)
        | null;

      if (!response.ok) {
        updateSlot(docType, {
          status: "failed",
          result: createFailedDocument(docType),
          errorMessage: body?.error ?? `Extraction failed (HTTP ${response.status}).`,
          errorDetails: body?.details ?? "Please try again or upload a clearer copy.",
        });
        return;
      }

      const extracted = body?.docs?.[0];
      if (!extracted) {
        updateSlot(docType, {
          status: "failed",
          result: createFailedDocument(docType),
          errorMessage: "Server returned an unexpected extraction response.",
          errorDetails: "Please retry extraction.",
        });
        return;
      }

      updateSlot(docType, {
        status: extracted.extractionStatus,
        result: extracted,
        errorMessage:
          extracted.extractionStatus === "failed"
            ? "No readable fields could be extracted from this document."
            : null,
        errorDetails:
          extracted.extractionStatus === "failed"
            ? "Upload a clearer, uncropped image or PDF and retry."
            : null,
      });
    } catch {
      updateSlot(docType, {
        status: "failed",
        result: createFailedDocument(docType),
        errorMessage: "Network error while contacting the extraction API.",
        errorDetails: "Check your connection and retry.",
      });
    }
  }

  async function handleExtractAll() {
    if (selectedTypes.length === 0 || isExtractingAll || isVerifying) {
      return;
    }

    setFlags(null);
    setVerificationError(null);
    setIsExtractingAll(true);
    try {
      await Promise.allSettled(
        selectedTypes.map((docType) => extractSingleDocument(docType)),
      );
    } finally {
      setIsExtractingAll(false);
    }
  }

  async function handleRunVerification() {
    if (!canRunVerification || isExtractingAll || isVerifying) {
      return;
    }

    setIsVerifying(true);
    setVerificationError(null);
    setFlags(null);

    try {
      const response = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ docs: aggregatedResponse.docs }),
      });

      const body = (await response.json().catch(() => null)) as
        | (Partial<VerificationResponse> & ApiErrorPayload)
        | null;

      if (!response.ok) {
        setVerificationError(
          body?.error ?? `Verification failed (HTTP ${response.status}).`,
        );
        return;
      }

      if (!Array.isArray(body?.flags)) {
        setVerificationError(
          "The verification service returned an unexpected response.",
        );
        return;
      }

      setFlags(body.flags);
      router.push("/results");
    } catch {
      setVerificationError(
        "Network error while contacting the verification API. Please try again.",
      );
    } finally {
      setIsVerifying(false);
    }
  }

  // Aggregated output conforming to the shared ExtractionResponse contract.
  const aggregatedResponse: ExtractionResponse = {
    docs: DOCUMENT_TYPES.map((type) => slots[type].result).filter(
      (doc): doc is ExtractedDocument => doc !== null,
    ),
  };

  const errorsByType: Partial<
    Record<DocumentType, { message: string; details?: string }>
  > = {};
  for (const type of DOCUMENT_TYPES) {
    const slot = slots[type];
    if (slot.errorMessage) {
      errorsByType[type] = {
        message: slot.errorMessage,
        details: slot.errorDetails ?? undefined,
      };
    }
  }

  return (
    <div className="space-y-9">
      {/* Privacy & Synthetic Data Notice */}
      <div className="flex items-start gap-3.5 rounded-2xl border border-teal-400/20 bg-gradient-to-r from-teal-500/[0.09] via-indigo-500/[0.05] to-transparent px-4 py-3.5 backdrop-blur-md sm:px-5">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-teal-400/25 bg-teal-500/15 text-teal-200">
          <svg
            aria-hidden="true"
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4" />
            <path d="M12 8h.01" />
          </svg>
        </div>
        <div className="min-w-0 text-[14px] leading-relaxed sm:text-[15px]">
          <p className="font-medium text-teal-100">
            Use synthetic documents only for development and demonstrations.
          </p>
          <p className="mt-0.5 text-[13px] text-slate-300/85">
            Files are processed in memory and discarded after extraction. Aadhaar numbers are never extracted, and bank account numbers remain masked throughout the interface.
          </p>
        </div>
      </div>

      {/* Upload Section Header + Action Controls */}
      <section aria-label="Upload documents" className="space-y-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-white sm:text-[24px]">
              Upload Your Documents
            </h2>
            <p className="mt-1 text-[15px] text-slate-400">
              Select up to four EPF-related documents to run structured extraction.
            </p>
          </div>
          <div className="flex items-center gap-2 text-[13px] text-slate-300">
            <div className="flex items-center gap-1" aria-hidden="true">
              {DOCUMENT_TYPES.map((type) => {
                const isSelected = slots[type].file !== null;
                const isDone = slots[type].status === "success";
                return (
                  <span
                    key={type}
                    className={`h-1.5 w-5 rounded-full transition-colors ${
                      isDone
                        ? "bg-emerald-400"
                        : isSelected
                          ? "bg-gradient-to-r from-violet-400 to-cyan-300"
                          : "bg-white/[0.12]"
                    }`}
                  />
                );
              })}
            </div>
            <span className="font-medium">
              {selectedTypes.length}/{DOCUMENT_TYPES.length} selected
            </span>
          </div>
        </div>

        {/* Glass Controls Toolbar */}
        <div className="rounded-2xl bg-gradient-to-r from-white/[0.1] via-indigo-400/[0.12] to-teal-400/[0.12] p-[1px]">
          <div className="flex flex-col gap-4 rounded-[15px] bg-[#0b1222]/90 p-4 backdrop-blur-xl sm:flex-row sm:items-end sm:justify-between sm:px-5">
            <div className="flex flex-col gap-1.5 sm:min-w-[260px]">
              <label
                htmlFor="extraction-language"
                className="text-xs font-medium uppercase tracking-wider text-slate-400"
              >
                Document Language (Optional)
              </label>
              <select
                id="extraction-language"
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                disabled={isExtractingAll || isVerifying}
                className="w-full rounded-xl border border-white/[0.12] bg-[#070c18] px-3.5 py-2.5 text-[15px] text-slate-100 transition focus:border-teal-400/60 focus:outline-none focus:ring-2 focus:ring-teal-400/25 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {COMMON_EXTRACTION_LANGUAGES.map((lang) => (
                  <option
                    key={lang.code}
                    value={lang.code}
                    className="bg-[#0b1222] text-slate-100"
                  >
                    {lang.label} ({lang.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3 sm:justify-end">
              <button
                type="button"
                onClick={handleResetAll}
                disabled={
                  isExtractingAll || isVerifying || selectedTypes.length === 0
                }
                className="rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-2.5 text-[15px] font-medium text-slate-200 transition hover:border-white/[0.22] hover:bg-white/[0.09] focus:outline-none focus:ring-2 focus:ring-indigo-400/35 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Clear all
              </button>
              <button
                type="button"
                onClick={() => void handleExtractAll()}
                disabled={
                  isExtractingAll || isVerifying || selectedTypes.length === 0
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-teal-600 px-5 py-2.5 text-[15px] font-semibold text-white shadow-[0_10px_28px_-10px_rgba(79,70,229,0.7)] transition-all duration-200 hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-teal-400/50 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
              >
                {isExtractingAll ? (
                  <>
                    <svg
                      aria-hidden="true"
                      className="h-4 w-4 animate-spin"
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
                    Extracting…
                  </>
                ) : (
                  <>
                    <svg
                      aria-hidden="true"
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M12 3v3" />
                      <path d="m18.36 5.64-2.12 2.12" />
                      <path d="M21 12h-3" />
                      <path d="m18.36 18.36-2.12-2.12" />
                      <path d="M12 21v-3" />
                      <path d="m5.64 18.36 2.12-2.12" />
                      <path d="M3 12h3" />
                      <path d="m5.64 5.64 2.12 2.12" />
                    </svg>
                    Extract Details
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Upload Cards Grid */}
        <div className="grid gap-5 md:grid-cols-2 lg:gap-6">
          {DOCUMENT_TYPES.map((docType) => {
            const slot = slots[docType];
            return (
              <DocumentCard
                key={docType}
                docType={docType}
                file={slot.file}
                status={slot.status}
                confidence={slot.result?.confidence}
                errorMessage={slot.errorMessage}
                errorDetails={slot.errorDetails}
                disabled={isExtractingAll || isVerifying}
                onFileSelect={handleFileSelect}
                onFileRemove={handleFileRemove}
                onRetry={(type) => void extractSingleDocument(type)}
              />
            );
          })}
        </div>
      </section>

      {/* Extracted Information Review */}
      <ExtractedDetails
        docs={aggregatedResponse.docs}
        errorsByType={errorsByType}
        onRetry={(type) => void extractSingleDocument(type)}
      />

      {selectedTypes.length > 0 && (
        <section
          aria-label="Run document verification"
          className="space-y-3 rounded-2xl border border-teal-400/20 bg-[#0b1222]/80 p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">
                Verify extracted documents
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Verification is available once every selected document has a
                successful extraction.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleRunVerification()}
              disabled={!canRunVerification || isExtractingAll || isVerifying}
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_28px_-10px_rgba(20,184,166,0.55)] transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-teal-300/50 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
            >
              {isVerifying ? "Running Verification…" : "Run Verification"}
            </button>
          </div>

          {!canRunVerification && (
            <p className="text-xs leading-relaxed text-amber-200/90">
              {selectedTypes.some(
                (type) =>
                  slots[type].status === "partial" ||
                  slots[type].status === "failed",
              )
                ? "One or more selected documents are partial or failed. Re-run extraction or replace those documents before verification."
                : "Run Extract Details to finish every selected document before verification."}
            </p>
          )}

          {verificationError && (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200"
            >
              {verificationError}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
