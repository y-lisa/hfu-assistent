import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ChatMarkdown } from "@/components/chat/chat-markdown";
import { prisma } from "@/lib/prisma";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const doc = await prisma.document.findUnique({ where: { id }, select: { title: true } });
  return { title: doc ? `${doc.title} – Kunnskapsbase` : "Dokument" };
}

export default async function DocumentPage({ params }: PageProps) {
  const { id } = await params;
  const document = await prisma.document.findUnique({
    where: { id },
    include: { chunks: { orderBy: { createdAt: "asc" } } },
  });

  if (!document) notFound();

  const ext = document.title.split(".").pop()?.toLowerCase() ?? "";
  const isPdf = ext === "pdf";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex shrink-0 items-center gap-3 border-b border-[--color-border-default] bg-[--color-bg-surface] px-6 py-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-md text-sm text-[--color-text-secondary] transition-colors duration-150 hover:text-[--color-text-primary] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[--color-border-focus]"
        >
          <ArrowLeft className="h-4 w-4" />
          Tilbake
        </Link>
        <span className="select-none text-[--color-border-strong]">/</span>
        <FileText className="h-4 w-4 shrink-0 text-[--color-text-tertiary]" />
        <p className="truncate text-sm font-medium text-[--color-text-primary]">{document.title}</p>
      </header>

      {isPdf && document.sourceUrl ? (
        <iframe
          src={document.sourceUrl}
          className="w-full flex-1 border-0"
          title={document.title}
        />
      ) : (
        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
          <div className="mx-auto max-w-4xl px-6 py-8">
            {document.chunks.length > 0 ? (
              <ChatMarkdown content={document.chunks.map((c) => c.content).join("\n\n")} />
            ) : (
              <p className="text-sm text-[--color-text-secondary]">
                Ingen innhold tilgjengelig for dette dokumentet.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
