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
    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
      <label
        htmlFor={id}
        className="text-xs font-medium text-neutral-600 dark:text-neutral-300"
      >
        Language
      </label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value as SupportedLanguage)}
        className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 shadow-xs outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
      >
        {LANGUAGE_OPTIONS.map((option) => (
          <option key={option.code} value={option.code}>
            {option.nativeLabel} — {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
