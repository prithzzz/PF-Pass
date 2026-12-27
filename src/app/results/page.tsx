"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ExtractedDocument, VerificationFlag } from "@/types";
import { VerificationDashboard } from "@/components/verification/VerificationDashboard";

const STORAGE_KEY = "pf-pass:extracted-docs";

const SAMPLE_PRESETS: Record<
  string,
  { label: string; docs: ExtractedDocument[] }
> = {
  matching: {
    label: "All Matching (Green)",
    docs: [
      {
        type: "aadhaar",
        name: "Asha Test User",
        fatherName: "Mohan Test Parent",
        dob: "1995-04-20",
        account: null,
        ifsc: null,
        doj: null,
        doe: null,
        extractionStatus: "success",
      },
      {
        type: "pan",
        name: "Asha Test User",
        fatherName: "Mohan Test Parent",
        dob: "1995-04-20",
        account: null,
        ifsc: null,
        doj: null,
        doe: null,
        extractionStatus: "success",
      },
      {
        type: "bank",
        name: "Asha Test User",
        fatherName: null,
        dob: null,
        account: "000012345678",
        ifsc: "FAKE0001234",
        doj: null,
        doe: null,
        extractionStatus: "success",
      },
      {
        type: "uan",
        name: "Asha Test User",
        fatherName: "Mohan Test Parent",
        dob: "1995-04-20",
        account: "000012345678",
        ifsc: "FAKE0001234",
        doj: "2020-01-10",
        doe: "2024-06-30",
        extractionStatus: "success",
      },
    ],
  },
  mismatch: {
    label: "Discrepancies (Red)",
    docs: [
      {
        type: "aadhaar",
        name: "Asha Test User",
        fatherName: "Mohan Test Parent",
        dob: "1995-04-20",
        account: null,
        ifsc: null,
        doj: null,
        doe: null,
        extractionStatus: "success",
      },
      {
        type: "pan",
        name: "Asha Different Name",
        fatherName: "Mohan Test Parent",
        dob: "1995-05-20",
        account: null,
        ifsc: null,
        doj: null,
        doe: null,
        extractionStatus: "success",
      },
      {
        type: "bank",
        name: "Asha Test User",
        fatherName: null,
        dob: null,
        account: "000087654321",
        ifsc: "TEST0009999",
        doj: null,
        doe: null,
        extractionStatus: "success",
      },
      {
        type: "uan",
        name: "Asha Test User",
        fatherName: "Other Test Guardian",
        dob: "1995-04-20",
        account: "000012345678",
        ifsc: "FAKE0001234",
        doj: "2024-06-01",
        doe: "2024-01-15",
        extractionStatus: "success",
      },
    ],
  },
  incomplete: {
    label: "Missing / Ambiguous (Amber)",
    docs: [
      {
        type: "aadhaar",
        name: "Asha Test User",
        fatherName: "Mohan Test Parent",
        dob: "1995-04-20",
        account: null,
        ifsc: null,
        doj: null,
        doe: null,
        extractionStatus: "success",
      },
      {
        type: "pan",
        name: "Asha T. User",
        fatherName: null,
        dob: null,
        account: null,
        ifsc: null,
        doj: null,
        doe: null,
        extractionStatus: "partial",
      },
      {
        type: "bank",
        name: null,
        fatherName: null,
        dob: null,
        account: "000012345678",
        ifsc: null,
        doj: null,
        doe: null,
        extractionStatus: "success",
      },
      {
        type: "uan",
        name: "Asha Test User",
        fatherName: "Mohan Test Parent",
        dob: "1995-04-20",
        account: "000012345678",
        ifsc: "FAKE0001234",
        doj: "2020-01-10",
        doe: null,
        extractionStatus: "success",
      },
    ],
  },
};

export default function ResultsPage() {
  const [flags, setFlags] = useState<VerificationFlag[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sourceLabel, setSourceLabel] = useState<string | null>(null);

  async function runVerification(docs: ExtractedDocument[], label: string) {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ docs }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data?.error ?? "Verification failed.");
        setFlags(null);
        return;
      }

      setFlags(data.flags ?? []);
      setSourceLabel(label);
    } catch {
      setError("Could not reach /api/check. Please try again.");
      setFlags(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (!saved) {
        return;
      }
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        void runVerification(parsed, "Uploaded Documents");
      }
    } catch {
      // Ignore malformed sessionStorage and show sample/empty state
    }
  }, []);

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-8 text-zinc-900 dark:bg-black dark:text-zinc-50 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/"
              className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              ← Back to PF Pass Home
            </Link>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">
              Verification Results
            </h1>
            {sourceLabel && (
              <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">
                Source: {sourceLabel}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {Object.entries(SAMPLE_PRESETS).map(([key, preset]) => (
              <button
                key={key}
                type="button"
                disabled={loading}
                onClick={() =>
                  void runVerification(
                    preset.docs,
                    `Synthetic Sample — ${preset.label}`,
                  )
                }
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </header>

        {loading && (
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
            Running deterministic verification checks...
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
          >
            {error}
          </div>
        )}

        {!loading && !error && flags === null && (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center dark:border-zinc-700 dark:bg-zinc-950">
            <h2 className="text-base font-semibold">
              No uploaded documents loaded yet
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-zinc-600 dark:text-zinc-400">
              Document upload (Module A) is not connected yet. Choose a
              synthetic sample preset above to test Module B&apos;s{" "}
              <code className="rounded bg-zinc-100 px-1 py-0.5 font-mono text-xs dark:bg-zinc-900">
                POST /api/check
              </code>{" "}
              and verification dashboard.
            </p>
          </div>
        )}

        {!loading && flags !== null && <VerificationDashboard flags={flags} />}
      </div>
    </div>
  );
}
