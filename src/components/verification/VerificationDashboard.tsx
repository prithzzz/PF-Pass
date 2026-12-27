import type { VerificationFlag } from "@/types";
import { RiskSummary } from "./RiskSummary";
import { VerificationCard } from "./VerificationCard";

interface VerificationDashboardProps {
  flags: VerificationFlag[];
}

const CHECK_ORDER: Record<string, number> = {
  name: 0,
  dob: 1,
  fatherName: 2,
  exitDate: 3,
  bank: 4,
};

function orderFlagsByCheck(flags: VerificationFlag[]): VerificationFlag[] {
  return [...flags].sort((a, b) => {
    const orderA = CHECK_ORDER[a.check] ?? Number.MAX_SAFE_INTEGER;
    const orderB = CHECK_ORDER[b.check] ?? Number.MAX_SAFE_INTEGER;
    return orderA - orderB;
  });
}

export function VerificationDashboard({ flags }: VerificationDashboardProps) {
  const orderedFlags = orderFlagsByCheck(flags);

  return (
    <div className="space-y-5">
      <RiskSummary flags={flags} />

      {orderedFlags.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-600 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-400">
          No verification results to display yet.
        </div>
      ) : (
        <div className="space-y-4">
          {orderedFlags.map((flag, index) => (
            <VerificationCard key={`${flag.check}-${index}`} flag={flag} />
          ))}
        </div>
      )}

      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Disclaimer: PF Pass is a preliminary document pre-checker. It does not
        guarantee EPFO claim approval or rejection and does not replace official
        EPFO verification.
      </p>
    </div>
  );
}
