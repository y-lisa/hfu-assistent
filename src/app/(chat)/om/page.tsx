import { readFile } from "fs/promises";
import path from "path";

import type { Metadata } from "next";

import { ChatMarkdown } from "@/components/chat/chat-markdown";

export const metadata: Metadata = {
  title: "Om HFU Assistent",
  description: "Informasjon om HFU Assistent — funksjoner, teknologi og oppsett.",
};

export default async function OmPage() {
  let markdown: string;
  try {
    const readmePath = path.join(process.cwd(), "README.md");
    markdown = await readFile(readmePath, "utf-8");
  } catch {
    markdown = "# Kunne ikke laste README\n\nFant ikke `README.md` i prosjektmappen.";
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        <div className="mx-auto max-w-4xl px-6 py-8">
            <ChatMarkdown content={markdown} />
        </div>
      </div>
    </div>
  );
}
