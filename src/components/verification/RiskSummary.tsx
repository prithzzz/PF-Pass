import type { VerificationFlag, VerificationLevel } from "@/types";
import { StatusBadge } from "./StatusBadge";

interface RiskSummaryProps {
  flags: VerificationFlag[];
}

function getOverallLevel(counts: Record<VerificationLevel, number>): VerificationLevel {
  if (counts.red > 0) {
    return "red";
  }
  if (counts.amber > 0) {
    return "amber";
  }
  return "green";
}

function getOverallMessage(
  overallLevel: VerificationLevel,
  total: number,
  counts: Record<VerificationLevel, number>,
): string {
  if (total === 0) {
    return "No verification checks are available yet.";
  }
  if (overallLevel === "red") {
    return `${counts.red} potential discrepancy check${counts.red === 1 ? "" : "s"} flagged for attention before proceeding.`;
  }
  if (overallLevel === "amber") {
    return `${counts.amber} check${counts.amber === 1 ? "" : "s"} need manual review due to missing, incomplete, or ambiguous information.`;
  }
  return `No discrepancies were detected across the ${total} checks using the available information.`;
}

export function RiskSummary({ flags }: RiskSummaryProps) {
  const counts: Record<VerificationLevel, number> = {
    red: 0,
    amber: 0,
    green: 0,
  };

  for (const flag of flags) {
    counts[flag.level] += 1;
  }

  const overallLevel = getOverallLevel(counts);
  const message = getOverallMessage(overallLevel, flags.length, counts);

  return (
    <section
      aria-label="Verification risk summary"
      className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-950"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            Verification Summary
          </h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            {message}
          </p>
        </div>
        <StatusBadge level={overallLevel} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-red-200 bg-red-50/70 p-3 dark:border-red-900/70 dark:bg-red-950/30">
          <p className="text-xs font-medium text-red-800 dark:text-red-300">
            Needs Attention (RED)
          </p>
          <p className="mt-1 text-2xl font-semibold text-red-900 dark:text-red-100">
            {counts.red}
          </p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900/70 dark:bg-amber-950/30">
          <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
            Manual Review (AMBER)
          </p>
          <p className="mt-1 text-2xl font-semibold text-amber-900 dark:text-amber-100">
            {counts.amber}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900/70 dark:bg-emerald-950/30">
          <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
            No Discrepancy (GREEN)
          </p>
          <p className="mt-1 text-2xl font-semibold text-emerald-900 dark:text-emerald-100">
            {counts.green}
          </p>
        </div>
      </div>
    </section>
  );
}
