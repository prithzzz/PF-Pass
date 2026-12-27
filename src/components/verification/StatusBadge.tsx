import type { VerificationLevel } from "@/types";

interface StatusBadgeProps {
  level: VerificationLevel;
}

const STATUS_STYLES: Record<
  VerificationLevel,
  { label: string; badgeClass: string; dotClass: string }
> = {
  red: {
    label: "RED · Needs Attention",
    badgeClass:
      "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200",
    dotClass: "bg-red-600 dark:bg-red-400",
  },
  amber: {
    label: "AMBER · Review Needed",
    badgeClass:
      "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200",
    dotClass: "bg-amber-500 dark:bg-amber-400",
  },
  green: {
    label: "GREEN · No Discrepancy",
    badgeClass:
      "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200",
    dotClass: "bg-emerald-600 dark:bg-emerald-400",
  },
};

export function StatusBadge({ level }: StatusBadgeProps) {
  const style = STATUS_STYLES[level];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide whitespace-nowrap ${style.badgeClass}`}
      aria-label={`Verification status: ${style.label}`}
    >
      <span
        className={`h-2 w-2 rounded-full ${style.dotClass}`}
        aria-hidden="true"
      />
      {style.label}
    </span>
  );
}
