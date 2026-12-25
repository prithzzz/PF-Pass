import type { VerificationFlag } from "@/types";
import { EvidenceComparison } from "./EvidenceComparison";
import { StatusBadge } from "./StatusBadge";

interface VerificationCardProps {
  flag: VerificationFlag;
}

const CHECK_METADATA: Record<string, { title: string; subtitle: string }> = {
  name: {
    title: "Name Consistency",
    subtitle: "Compares account holder name across Aadhaar, PAN, Bank, and UAN.",
  },
  dob: {
    title: "Date of Birth Consistency",
    subtitle: "Compares date of birth across Aadhaar, PAN, and UAN.",
  },
  fatherName: {
    title: "Father's Name Consistency",
    subtitle: "Compares father's name across Aadhaar, PAN, and UAN.",
  },
  exitDate: {
    title: "UAN Date of Exit",
    subtitle: "Checks whether a valid exit date is recorded on the UAN profile.",
  },
  bank: {
    title: "Bank Details Verification",
    subtitle:
      "Compares account number, IFSC code, and holder name between Bank and UAN.",
  },
};

function getCheckMeta(check: string): { title: string; subtitle: string } {
  return (
    CHECK_METADATA[check] ?? {
      title: check,
      subtitle: "Preliminary verification check result.",
    }
  );
}

export function VerificationCard({ flag }: VerificationCardProps) {
  const meta = getCheckMeta(flag.check);
  const evidence = flag.evidence ?? [];
  const hasExplanation =
    typeof flag.explanation === "string" && flag.explanation.trim().length > 0;
  const hasFix = typeof flag.fix === "string" && flag.fix.trim().length > 0;

  return (
    <article className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            {meta.title}
          </h3>
          <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">
            {meta.subtitle}
          </p>
        </div>
        <StatusBadge level={flag.level} />
      </div>

      <div className="mt-4">
        <EvidenceComparison values={flag.values} />
      </div>

      {evidence.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Evidence sources:
          </span>
          {evidence.map((label) => (
            <span
              key={label}
              className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
            >
              {label}
            </span>
          ))}
        </div>
      )}

      {(hasExplanation || hasFix) && (
        <div className="mt-4 space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-sm dark:border-zinc-800 dark:bg-zinc-900/60">
          {hasExplanation && (
            <div>
              <p className="text-xs font-semibold tracking-wide text-zinc-600 uppercase dark:text-zinc-400">
                Explanation
              </p>
              <p className="mt-1 text-zinc-800 dark:text-zinc-200">
                {flag.explanation}
              </p>
            </div>
          )}
          {hasFix && (
            <div>
              <p className="text-xs font-semibold tracking-wide text-zinc-600 uppercase dark:text-zinc-400">
                Suggested Action
              </p>
              <p className="mt-1 text-zinc-800 dark:text-zinc-200">{flag.fix}</p>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
