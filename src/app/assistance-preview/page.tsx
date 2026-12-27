"use client";

import { useState } from "react";
import { ExplanationPanel } from "@/components/assistance/ExplanationPanel";
import {
  MOCK_FLAGS_ALL_GREEN,
  MOCK_FLAGS_MISSING_DATA,
  MOCK_FLAGS_MIXED,
} from "@/lib/ai/mock-flags";
import type { VerificationFlag } from "@/types";

type ScenarioKey = "mixed" | "missing" | "green" | "custom";

const SCENARIOS: Record<
  Exclude<ScenarioKey, "custom">,
  { label: string; description: string; flags: VerificationFlag[] }
> = {
  mixed: {
    label: "Mixed Mismatches",
    description: "Name, DOB, father's name, bank mismatches + missing exit date",
    flags: MOCK_FLAGS_MIXED,
  },
  missing: {
    label: "Missing Data",
    description: "Amber items needing manual review (not confirmed mismatches)",
    flags: MOCK_FLAGS_MISSING_DATA,
  },
  green: {
    label: "All Green",
    description: "No discrepancies found across uploaded documents",
    flags: MOCK_FLAGS_ALL_GREEN,
  },
};

export default function AssistancePreviewPage() {
  const [scenario, setScenario] = useState<ScenarioKey>("mixed");
  const [draftJson, setDraftJson] = useState(() =>
    JSON.stringify(MOCK_FLAGS_MIXED, null, 2),
  );
  const [customFlags, setCustomFlags] = useState<VerificationFlag[]>(MOCK_FLAGS_MIXED);
  const [customVersion, setCustomVersion] = useState(0);
  const [jsonError, setJsonError] = useState<string | null>(null);

  const activeFlags =
    scenario === "custom" ? customFlags : SCENARIOS[scenario].flags;

  const handleSelectScenario = (key: Exclude<ScenarioKey, "custom">) => {
    setScenario(key);
    setDraftJson(JSON.stringify(SCENARIOS[key].flags, null, 2));
    setJsonError(null);
  };

  const handleApplyCustom = () => {
    try {
      const parsed = JSON.parse(draftJson) as unknown;
      if (!Array.isArray(parsed)) {
        setJsonError("JSON must be an array of VerificationFlag objects.");
        return;
      }
      setCustomFlags(parsed as VerificationFlag[]);
      setCustomVersion((prev) => prev + 1);
      setScenario("custom");
      setJsonError(null);
    } catch {
      setJsonError("Invalid JSON. Please fix syntax errors and try again.");
    }
  };

  return (
    <main className="min-h-screen bg-[#060c17] text-slate-100 [background-image:radial-gradient(ellipse_at_top_left,rgba(16,185,129,0.10),transparent_45%),radial-gradient(ellipse_at_top_right,rgba(56,189,248,0.08),transparent_45%)]">
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
        <header className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-400">
            PF Pass · AI Assistance
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            AI Guidance &amp; Voice Assistance
          </h1>
          <p className="max-w-2xl text-sm text-slate-400">
            Review plain-language explanations, listen in your preferred language,
            and download a masked correction request letter before submitting your
            EPF claim.
          </p>
        </header>

        <section className="space-y-3 rounded-2xl border border-teal-500/20 bg-[#0b1626]/85 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Select Verification Scenario
          </p>

          <div className="grid gap-2.5 sm:grid-cols-3">
            {(Object.keys(SCENARIOS) as Array<Exclude<ScenarioKey, "custom">>).map(
              (key) => {
                const item = SCENARIOS[key];
                const isSelected = scenario === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectScenario(key)}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      isSelected
                        ? "border-teal-400/60 bg-teal-500/12 ring-1 ring-teal-400/30"
                        : "border-slate-700/60 bg-[#111e30]/75 hover:border-slate-600"
                    }`}
                  >
                    <p
                      className={`text-sm font-semibold ${
                        isSelected ? "text-teal-200" : "text-white"
                      }`}
                    >
                      {item.label}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {item.description}
                    </p>
                  </button>
                );
              },
            )}
          </div>

          <details className="rounded-xl border border-slate-700/60 bg-[#0d192a]/80 p-3">
            <summary className="cursor-pointer text-xs font-medium text-slate-300 hover:text-white">
              Inspect or paste custom VerificationFlag[] JSON
            </summary>
            <div className="mt-3 space-y-2.5">
              <textarea
                value={draftJson}
                onChange={(event) => setDraftJson(event.target.value)}
                rows={8}
                className="w-full rounded-xl border border-slate-700/70 bg-[#07101c] p-3 font-mono text-xs text-slate-200 outline-none focus:border-teal-400/70"
              />
              {jsonError && (
                <p className="text-xs text-rose-300">{jsonError}</p>
              )}
              <button
                type="button"
                onClick={handleApplyCustom}
                className="rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:brightness-110"
              >
                Apply Custom JSON
              </button>
            </div>
          </details>
        </section>

        <ExplanationPanel
          key={`${scenario}-${customVersion}`}
          flags={activeFlags}
        />
      </div>
    </main>
  );
}
