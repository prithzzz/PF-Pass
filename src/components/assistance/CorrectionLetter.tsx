"use client";

import { useMemo, useState } from "react";
import { buildCorrectionLetter } from "@/lib/ai/correction-generator";
import type { FlagExplanation, SupportedLanguage } from "@/lib/ai/types";
import type { VerificationFlag } from "@/types";

interface CorrectionLetterProps {
  flags: VerificationFlag[];
  items?: FlagExplanation[];
  language: SupportedLanguage;
}

export function CorrectionLetter({
  flags,
  items,
  language,
}: CorrectionLetterProps) {
  const [applicantName, setApplicantName] = useState("");
  const [uanMasked, setUanMasked] = useState("");
  const [employerName, setEmployerName] = useState("");
  const [copied, setCopied] = useState(false);

  const draft = useMemo(
    () =>
      buildCorrectionLetter({
        flags,
        items,
        language,
        applicantName,
        uanMasked,
        employerName,
      }),
    [flags, items, language, applicantName, uanMasked, employerName],
  );

  const handleDownload = () => {
    const blob = new Blob([draft.body], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = draft.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draft.body);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Correction Request Letter Draft
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {draft.issueCount > 0
              ? `${draft.issueCount} flagged item(s) included. Account numbers remain masked.`
              : "No red or amber items to include."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-800 transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900"
          >
            {copied ? "Copied" : "Copy"}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
          >
            Download .txt
          </button>
        </div>
      </div>

      {draft.issueCount > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-xs text-neutral-600 dark:text-neutral-300">
            Full Name (optional)
            <input
              type="text"
              value={applicantName}
              onChange={(event) => setApplicantName(event.target.value)}
              placeholder="As per official record"
              className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-900 outline-none focus:border-blue-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-neutral-600 dark:text-neutral-300">
            Masked UAN (optional)
            <input
              type="text"
              value={uanMasked}
              onChange={(event) => setUanMasked(event.target.value)}
              placeholder="XXXXXXXX1234"
              className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-900 outline-none focus:border-blue-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-neutral-600 dark:text-neutral-300">
            Employer Name (optional)
            <input
              type="text"
              value={employerName}
              onChange={(event) => setEmployerName(event.target.value)}
              placeholder="Establishment name"
              className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-900 outline-none focus:border-blue-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
            />
          </label>
        </div>
      )}

      <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-lg border border-neutral-200 bg-neutral-50 p-3 font-sans text-xs leading-relaxed text-neutral-800 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200">
        {draft.body}
      </pre>
    </div>
  );
}
