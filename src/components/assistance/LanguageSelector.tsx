"use client";

import { LANGUAGE_OPTIONS, type SupportedLanguage } from "@/lib/ai/types";

interface LanguageSelectorProps {
  value: SupportedLanguage;
  onChange: (language: SupportedLanguage) => void;
  disabled?: boolean;
  id?: string;
}

export function LanguageSelector({
  value,
  onChange,
  disabled = false,
  id = "pf-pass-language",
}: LanguageSelectorProps) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2.5">
      <label
        htmlFor={id}
        className="text-[11px] font-semibold uppercase tracking-wider text-slate-400"
      >
        Language
      </label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value as SupportedLanguage)}
        className="rounded-xl border border-slate-700/80 bg-[#0f1c2e] px-3.5 py-2 text-sm font-medium text-slate-100 outline-none transition focus:border-teal-400/70 focus:ring-2 focus:ring-teal-400/20 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {LANGUAGE_OPTIONS.map((option) => (
          <option
            key={option.code}
            value={option.code}
            className="bg-[#0b1524] text-slate-100"
          >
            {option.nativeLabel} — {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
