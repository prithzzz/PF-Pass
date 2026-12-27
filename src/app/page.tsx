import Link from "next/link";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 py-12 text-zinc-900 dark:bg-black dark:text-zinc-50 sm:px-6">
      <main className="w-full max-w-3xl space-y-8 rounded-2xl border border-zinc-200 bg-white p-8 shadow-xs dark:border-zinc-800 dark:bg-zinc-950">
        <div className="space-y-3">
          <span className="inline-block rounded-full border border-zinc-200 bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
            EPF Claim Pre-Checker
          </span>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            PF Pass
          </h1>
          <p className="text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
            Check your Aadhaar, PAN, Bank, and UAN details for potential
            discrepancies before submitting an EPF claim.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/20">
            <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
              1. Extract
            </p>
            <p className="mt-1 text-sm font-medium">Document Intelligence</p>
            <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
              Module A — ready
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/20">
            <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
              2. Verify
            </p>
            <p className="mt-1 text-sm font-medium">
              Verification &amp; Risk Engine
            </p>
            <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
              Module B — ready
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/20">
            <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
              3. Explain
            </p>
            <p className="mt-1 text-sm font-medium">
              AI &amp; Voice Assistance
            </p>
            <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
              Module C — ready
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/results"
            className="inline-flex items-center justify-center rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Open Verification Dashboard (/results)
          </Link>
        </div>

        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          PF Pass is a preliminary document-checking assistant. It does not
          guarantee EPFO claim approval or rejection and does not replace
          official EPFO verification.
        </p>
      </main>
    </div>
  );
}
