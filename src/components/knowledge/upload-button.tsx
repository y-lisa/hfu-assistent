"use client";

import { useState } from "react";
import { twMerge } from "tailwind-merge";
import { UploadButton as UTUploadButton } from "@/lib/uploadthing";

interface UploadButtonProps {
  /** Fires after client upload succeeds; filenames help the parent poll until DB rows exist. */
  onUploadComplete?: (files: readonly { name: string }[]) => void;
}

type Status = "idle" | "uploading" | "success" | "error";

export function UploadButton({ onUploadComplete }: UploadButtonProps) {
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  return (
    <div className="flex flex-col gap-3">
      <UTUploadButton
        endpoint="knowledgeUploader"
        config={{ cn: twMerge }}
        onUploadBegin={() => {
          setStatus("uploading");
          setErrorMessage("");
        }}
        onClientUploadComplete={(files) => {
          setStatus("success");
          onUploadComplete?.(files);
        }}
        onUploadError={(error) => {
          setStatus("error");
          setErrorMessage(error.message ?? "Opplasting feilet. Prøv igjen.");
        }}
        appearance={{
          button:
            "w-full h-9 px-4 py-2 rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 after:hidden transition-all",
          allowedContent: "text-xs text-muted-foreground mt-1 text-center",
          container: "flex flex-col gap-1 w-full",
        }}
        content={{
          button({ ready, isUploading }) {
            if (isUploading) return "Laster opp…";
            if (ready) return "Velg filer";
            return "Laster…";
          },
          allowedContent() {
            return "Tekstfiler: .pdf, .docx, .txt";
          },
        }}
      />

      {status === "error" && (
        <p className="text-xs px-3 py-2 rounded-md bg-[--color-error-bg] text-[--color-error-text] border border-[--color-error-border]">
          {errorMessage}
        </p>
      )}

      {status === "success" && (
        <p className="text-xs px-3 py-2 rounded-md bg-[--color-success-bg] text-[--color-success-text] border border-[--color-success-border]">
          Opplasting fullført — indeksering kjører i bakgrunnen.
        </p>
      )}
    </div>
  );
}
