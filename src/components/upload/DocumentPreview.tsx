"use client";

import { useEffect, useRef } from "react";

interface DocumentPreviewProps {
  file: File;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isPreviewableImage(file: File): boolean {
  const mime = file.type.toLowerCase();
  if (mime === "image/png" || mime === "image/jpeg") {
    return true;
  }
  const lowerName = file.name.toLowerCase();
  return (
    lowerName.endsWith(".png") ||
    lowerName.endsWith(".jpg") ||
    lowerName.endsWith(".jpeg")
  );
}

function getFileBadge(file: File): string {
  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith(".pdf")) return "PDF";
  if (lowerName.endsWith(".tif") || lowerName.endsWith(".tiff")) return "TIFF";
  if (lowerName.endsWith(".docx")) return "DOCX";
  if (lowerName.endsWith(".png")) return "PNG";
  if (lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")) return "JPG";
  return "FILE";
}

export function DocumentPreview({ file }: DocumentPreviewProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const canPreviewImage = isPreviewableImage(file);

  useEffect(() => {
    const imgElement = imgRef.current;
    if (!canPreviewImage || !imgElement) {
      return;
    }

    const url = URL.createObjectURL(file);
    imgElement.src = url;

    return () => {
      imgElement.removeAttribute("src");
      URL.revokeObjectURL(url);
    };
  }, [file, canPreviewImage]);

  const badge = getFileBadge(file);

  return (
    <div className="flex items-center gap-3.5 rounded-xl border border-white/[0.09] bg-[#070d1c]/80 p-3 shadow-inner shadow-black/30">
      <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/[0.1] bg-gradient-to-br from-indigo-500/15 to-teal-500/10">
        {canPreviewImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={imgRef}
            alt={`Preview of ${file.name}`}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center gap-0.5 text-indigo-200">
            <svg
              aria-hidden="true"
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <path d="M14 2v6h6" />
              <path d="M8 13h8" />
              <path d="M8 17h5" />
            </svg>
            <span className="text-[10px] font-semibold tracking-wider text-slate-300">
              {badge}
            </span>
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <p
          className="truncate text-[15px] font-medium text-slate-100"
          title={file.name}
        >
          {file.name}
        </p>
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span className="rounded-md border border-white/[0.08] bg-white/[0.05] px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-200">
            {badge}
          </span>
          <span>{formatFileSize(file.size)}</span>
          <span className="text-slate-600" aria-hidden="true">
            •
          </span>
          <span className="inline-flex items-center gap-1 text-teal-300/90">
            <svg
              aria-hidden="true"
              className="h-3 w-3"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            Local preview only
          </span>
        </div>
      </div>
    </div>
  );
}
