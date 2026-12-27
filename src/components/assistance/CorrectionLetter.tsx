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
    <div className="space-y-4 rounded-2xl border border-teal-500/20 bg-[#0b1626]/95 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-white">
              Correction Request Letter Draft
            </h3>
            <span className="inline-flex items-center gap-1 rounded-full border border-teal-400/30 bg-teal-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-teal-300">
              <svg
                aria-hidden="true"
                className="h-3 w-3"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 11c0-1.657 1.343-3 3-3m-6 6v-3a3 3 0 116 0v3m-8 0h10a2 2 0 012 2v4a2 2 0 01-2 2H7a2 2 0 01-2-2v-4a2 2 0 012-2z"
                />
              </svg>
              Masked
            </span>
          </div>
          <p className="text-xs text-slate-400">
            {draft.issueCount > 0
              ? `${draft.issueCount} flagged item(s) included. Account numbers remain masked.`
              : "No red or amber items to include."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-xl border border-slate-700/80 bg-[#122033] px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-teal-400/40 hover:text-white"
          >
            {copied ? "Copied" : "Copy"}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-sm shadow-teal-500/20 transition hover:brightness-110"
          >
            Download .txt
          </button>
        </div>
      </div>

      {draft.issueCount > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 rounded-xl border border-slate-700/60 bg-[#111e30]/80 p-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Full Name (Optional)
            <input
              type="text"
              value={applicantName}
              onChange={(event) => setApplicantName(event.target.value)}
              placeholder="As per official record"
              className="rounded-lg border border-slate-700/70 bg-[#0b1524] px-2.5 py-1.5 text-sm font-normal normal-case tracking-normal text-slate-100 placeholder-slate-500 outline-none focus:border-teal-400/70"
            />
          </label>
          <label className="flex flex-col gap-1.5 rounded-xl border border-slate-700/60 bg-[#111e30]/80 p-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Masked UAN (Optional)
            <input
              type="text"
              value={uanMasked}
              onChange={(event) => setUanMasked(event.target.value)}
              placeholder="XXXXXXXX1234"
              className="rounded-lg border border-slate-700/70 bg-[#0b1524] px-2.5 py-1.5 font-mono text-sm font-normal normal-case tracking-normal text-slate-100 placeholder-slate-500 outline-none focus:border-teal-400/70"
            />
          </label>
          <label className="flex flex-col gap-1.5 rounded-xl border border-slate-700/60 bg-[#111e30]/80 p-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Employer Name (Optional)
            <input
              type="text"
              value={employerName}
              onChange={(event) => setEmployerName(event.target.value)}
              placeholder="Establishment name"
              className="rounded-lg border border-slate-700/70 bg-[#0b1524] px-2.5 py-1.5 text-sm font-normal normal-case tracking-normal text-slate-100 placeholder-slate-500 outline-none focus:border-teal-400/70"
            />
          </label>
        </div>
      )}

      <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-700/60 bg-[#07101c] p-4 font-sans text-xs leading-relaxed text-slate-200">
        {draft.body}
      </pre>
    </div>
  );
}
