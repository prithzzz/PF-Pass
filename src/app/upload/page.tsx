import type { Metadata } from "next";
import { DocumentUpload } from "@/components/upload/DocumentUpload";

export const metadata: Metadata = {
  title: "Upload Documents | PF Pass",
  description:
    "Upload Aadhaar, PAN, bank passbook/cancelled cheque, and UAN profile documents to extract details using Sarvam Document AI.",
};

export default function UploadPage() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#060a14] text-slate-100 antialiased">
      {/* Subtle Midnight AI radial gradients */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/4 h-[520px] w-[720px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.14),transparent_70%)]" />
        <div className="absolute -top-24 right-0 h-[440px] w-[580px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(139,92,246,0.10),transparent_70%)]" />
        <div className="absolute bottom-0 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(20,184,166,0.08),transparent_72%)]" />
      </div>

      <main className="relative z-10 mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
        <header className="mb-10 flex flex-col gap-5 border-b border-white/[0.08] pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/25 bg-indigo-500/10 px-3 py-1 text-xs font-medium tracking-wide text-indigo-200">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-violet-400 to-teal-300"
                />
                PF Pass · Module A
              </span>
              <span className="inline-flex items-center rounded-full border border-teal-400/20 bg-teal-500/10 px-3 py-1 text-xs font-medium text-teal-200">
                Sarvam Document AI
              </span>
            </div>

            <h1 className="text-[32px] font-semibold leading-[1.15] tracking-[-0.025em] text-white sm:text-[36px]">
              Document Intelligence{" "}
              <span className="bg-gradient-to-r from-indigo-300 via-violet-200 to-teal-200 bg-clip-text text-transparent">
                Workspace
              </span>
            </h1>

            <p className="max-w-2xl text-[15px] leading-relaxed text-slate-300/90 sm:text-[16px]">
              Upload Aadhaar, PAN, bank passbook or cancelled cheque, and UAN profile documents.
              Each file is analyzed server-side and normalized into the shared PF Pass schema for preliminary verification.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 text-xs text-slate-300 backdrop-blur-md">
            <svg
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-teal-300"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            <div className="leading-snug">
              <p className="font-medium text-slate-100">Zero-storage processing</p>
              <p className="text-slate-400">API keys remain strictly server-side</p>
            </div>
          </div>
        </header>

        <DocumentUpload />

        <footer className="mt-14 border-t border-white/[0.08] pt-6 text-[13px] leading-relaxed text-slate-400">
          PF Pass is a preliminary document-checking assistant. It does not guarantee EPFO claim approval or rejection and does not replace official EPFO verification.
        </footer>
      </main>
    </div>
  );
}
