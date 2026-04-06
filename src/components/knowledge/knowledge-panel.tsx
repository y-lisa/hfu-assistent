"use client";

import { useCallback, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  BookOpen,
  File,
  FileAudio,
  FileImage,
  FileText,
  FileVideo,
  Loader2,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn, tealOutlinePillClass } from "@/lib/utils";

import { UploadButton } from "./upload-button";

interface Document {
  id: string;
  title: string;
  sourceUrl: string | null;
  createdAt: string;
}

function getFileIcon(filename: string) {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  if (["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(ext)) return FileImage;
  if (["mp3", "wav", "ogg", "m4a", "aac", "flac"].includes(ext)) return FileAudio;
  if (["mp4", "mov", "avi", "webm", "mkv"].includes(ext)) return FileVideo;
  if (["pdf", "doc", "docx", "txt", "md"].includes(ext)) return FileText;
  return File;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("nb-NO", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

interface KnowledgePanelProps {
  children: ReactNode;
}

export function KnowledgePanel({ children }: KnowledgePanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Document | null>(null);

  const fetchDocuments = useCallback(async (opts?: { silent?: boolean }): Promise<Document[] | null> => {
    if (!opts?.silent) setIsLoading(true);
    try {
      const res = await fetch("/api/documents");
      if (res.ok) {
        const data = (await res.json()) as Document[];
        setDocuments(data);
        return data;
      }
      return null;
    } finally {
      if (!opts?.silent) setIsLoading(false);
    }
  }, []);

  /** After upload, Inngest creates the Document row asynchronously — poll until it appears. */
  const pollUntilIndexed = useCallback(
    async (expectedNames: string[]) => {
      const unique = [...new Set(expectedNames)].filter(Boolean);
      if (unique.length === 0) return;

      const hasAll = (rows: Document[]) =>
        unique.every((name) => rows.some((d) => d.title === name));

      for (let attempt = 0; attempt < 60; attempt++) {
        const data = await fetchDocuments({ silent: true });
        if (data && hasAll(data)) return;
        await new Promise((r) => setTimeout(r, 1000));
      }
      await fetchDocuments({ silent: true });
    },
    [fetchDocuments]
  );

  const handleUploadComplete = useCallback(
    (files: readonly { name: string }[]) => {
      const names = files.map((f) => f.name);
      void pollUntilIndexed(names);
    },
    [pollUntilIndexed]
  );

  const handleSheetOpenChange = useCallback(
    (nextOpen: boolean) => {
      setIsOpen(nextOpen);
      if (nextOpen) void fetchDocuments();
    },
    [fetchDocuments]
  );

  const handleConfirmDelete = async (doc: Document) => {
    setDeletingId(doc.id);
    try {
      const res = await fetch(`/api/documents/${doc.id}`, { method: "DELETE" });
      if (res.ok) {
        setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
        setDeleteTarget(null);
        toast.success("Filen ble slettet.");
      } else {
        toast.error("Kunne ikke slette filen. Prøv igjen.");
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
    <Sheet open={isOpen} onOpenChange={handleSheetOpenChange}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        {/* Header */}
        <SheetHeader className="border-b border-border px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[--color-interactive-muted]">
              <BookOpen className="h-4 w-4 text-[--color-interactive-default]" />
            </div>
            <div className="min-w-0">
              <SheetTitle className="text-base font-semibold leading-tight">
                Kunnskapsbase
              </SheetTitle>
              <SheetDescription className="text-xs leading-snug">
                Filene skal inneholde intern eller praktisk informasjon, og ikke medisinsk kunnskap.
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Upload area */}
        <div className="border-b border-border px-6 py-5">
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-[--color-text-secondary]">
            Last opp filer
          </p>
          <UploadButton onUploadComplete={handleUploadComplete} />
        </div>

        {/* Document list */}
        <ScrollArea className="flex-1">
          <div className="px-6 py-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-medium uppercase tracking-wide text-[--color-text-secondary]">
                Indekserte filer
              </p>
              {documents.length > 0 && !isLoading && (
                <span className="text-xs text-[--color-text-tertiary]">
                  {documents.length} {documents.length === 1 ? "fil" : "filer"}
                </span>
              )}
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-[--color-text-tertiary]">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Laster...</span>
              </div>
            ) : documents.length === 0 ? (
              <div
                className={cn(
                  tealOutlinePillClass,
                  "w-full rounded-lg px-4 py-8 text-center text-[var(--color-text-primary)]"
                )}
              >
                <div className="flex flex-col items-center justify-center gap-2">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[--color-bg-subtle]">
                    <File className="h-5 w-5 text-[--color-text-tertiary]" />
                  </div>
                  <p className="text-sm font-medium text-[--color-text-secondary]">
                    Ingen filer lastet opp ennå
                  </p>
                  <p className="max-w-[220px] text-xs text-[--color-text-tertiary]">
                    Last opp filer ovenfor for å gi assistenten tilgang til din informasjon
                  </p>
                </div>
              </div>
            ) : (
              <ul className="flex flex-col gap-2">
                {documents.map((doc) => {
                  const Icon = getFileIcon(doc.title);
                  const isDeleting = deletingId === doc.id;
                  return (
                    <li
                      key={doc.id}
                      className={cn(
                        tealOutlinePillClass,
                        "group flex items-center gap-3 rounded-lg p-1 pr-3 text-[var(--color-text-primary)]"
                      )}
                    >
                      <Link
                        href={`/kunnskapsbase/${doc.id}`}
                        onClick={() => setIsOpen(false)}
                        className="flex min-w-0 flex-1 items-center gap-3 rounded-md p-2 transition-colors duration-150 hover:bg-[--color-bg-subtle] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[--color-border-focus]"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[--color-bg-subtle]">
                          <Icon className="h-4 w-4 text-[--color-text-secondary]" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[--color-text-primary]">
                            {doc.title}
                          </p>
                          <p className="text-xs text-[--color-text-tertiary]">
                            {formatDate(doc.createdAt)}
                          </p>
                        </div>
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(doc)}
                        disabled={isDeleting}
                        aria-label={`Slett ${doc.title}`}
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[--color-text-tertiary] opacity-0 transition-all duration-150 hover:bg-[--color-error-bg] hover:text-[--color-error-text] focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[--color-border-focus] group-hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {isDeleting ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Slette fil?</AlertDialogTitle>
            <AlertDialogDescription>
              Er du sikker på at du vil slette{" "}
              {deleteTarget ? (
                <span className="font-medium text-foreground">«{deleteTarget.title}»</span>
              ) : (
                "denne filen"
              )}
              ? Dette kan ikke angres.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Avbryt</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteTarget ? deletingId === deleteTarget.id : true}
              onClick={() => {
                if (deleteTarget) void handleConfirmDelete(deleteTarget);
              }}
            >
              {deleteTarget && deletingId === deleteTarget.id ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Sletter…
                </>
              ) : (
                "Slett"
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
