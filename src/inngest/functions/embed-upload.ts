import { inngest } from "@/lib/inngest";
import { prisma } from "@/lib/prisma";
import { embedText, extractTextWithGemini } from "@/lib/gemini";

interface UploadedFile {
  key: string;
  name: string;
  url: string;
  size: number;
  type: string;
}

function splitIntoChunks(text: string, size = 1500, overlap = 200): string[] {
  const chunks: string[] = [];
  let start = 0;
  while (start < text.length) {
    const end = Math.min(start + size, text.length);
    chunks.push(text.slice(start, end));
    if (end === text.length) break;
    start += size - overlap;
  }
  return chunks;
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Extract text from a PDF buffer.
 * Step 1: native text layer via PDFParse.
 * Step 2: Gemini vision (scanned / image-only PDF fallback).
 * Returns null if both strategies fail.
 */
async function extractPdfText(bytes: Buffer): Promise<string | null> {
  // Try local text extraction first (fast, no API cost)
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: bytes });
  try {
    const result = await parser.getText();
    const text = result.text?.trim();
    if (text && text.length > 50) {
      return text;
    }
  } catch {
    // parsing error — fall through to Gemini
  } finally {
    await parser.destroy();
  }

  // Fall back to Gemini vision for scanned / image-only PDFs
  console.info("PDFParse returned no text — attempting Gemini OCR fallback.");
  return extractTextWithGemini(bytes, "application/pdf");
}

/**
 * Extract plain text from a .docx buffer using Mammoth.
 * Returns null on failure.
 */
async function extractDocxText(bytes: Buffer): Promise<string | null> {
  try {
    const mammoth = (await import("mammoth")).default;
    const result = await mammoth.extractRawText({ buffer: bytes });
    const text = result.value?.trim();
    if (result.messages.some((m) => m.type === "error")) {
      console.warn("Mammoth reported errors:", result.messages);
    }
    return text && text.length > 0 ? text : null;
  } catch {
    return null;
  }
}

async function embedAndInsertTextChunks(
  documentId: string,
  text: string,
  fileName: string
) {
  const chunks = splitIntoChunks(text);
  for (const chunkText of chunks) {
    const embedding = await embedText(chunkText);
    await prisma.$executeRawUnsafe(
      `INSERT INTO "Chunk" (id, content, embedding, "documentId", "createdAt")
       VALUES ($1, $2, $3::vector, $4, NOW())`,
      crypto.randomUUID(),
      chunkText,
      JSON.stringify(embedding),
      documentId
    );
    await delay(50);
  }
  console.log(`Embedded ${chunks.length} text chunks for "${fileName}"`);
}

async function storeUnsupportedPlaceholder(documentId: string, fileName: string, reason: string) {
  await prisma.$executeRawUnsafe(
    `INSERT INTO "Chunk" (id, content, embedding, "documentId", "createdAt")
     VALUES ($1, $2, NULL, $3, NOW())`,
    crypto.randomUUID(),
    `[${fileName}] — ${reason}`,
    documentId
  );
}

export const embedUpload = inngest.createFunction(
  {
    id: "embed-upload",
    triggers: [{ event: "upload/file.completed" as const }],
  },
  async (ctx) => {
    const { files } = ctx.event.data as { files: UploadedFile[] };
    const step = ctx.step;

    for (const file of files) {
      await step.run(`embed-file-${file.key}`, async () => {
        try {
          const document = await prisma.document.create({
            data: {
              title: file.name,
              sourceUrl: file.url,
            },
          });

          const res = await fetch(file.url);
          if (!res.ok) throw new Error(`Failed to fetch ${file.url}: ${res.status}`);
          const bytes = Buffer.from(await res.arrayBuffer());

          // ── PDF ──────────────────────────────────────────────────────────────
          if (file.type === "application/pdf") {
            const text = await extractPdfText(bytes);
            if (text) {
              await embedAndInsertTextChunks(document.id, text, file.name);
            } else {
              console.error(`Could not extract any text from PDF "${file.name}" (local + Gemini both failed).`);
              await storeUnsupportedPlaceholder(
                document.id,
                file.name,
                "tekstutvinning mislyktes (skannet PDF uten lesbar tekst)"
              );
            }

          // ── Word .docx ────────────────────────────────────────────────────
          } else if (
            file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          ) {
            const text = await extractDocxText(bytes);
            if (text) {
              await embedAndInsertTextChunks(document.id, text, file.name);
            } else {
              console.error(`Could not extract text from .docx "${file.name}".`);
              await storeUnsupportedPlaceholder(
                document.id,
                file.name,
                "tekstutvinning av Word-dokument mislyktes"
              );
            }

          // ── Legacy Word .doc — not supported ──────────────────────────────
          } else if (file.type === "application/msword") {
            console.warn(`Legacy .doc format not supported for "${file.name}". Ask user to save as .docx or PDF.`);
            await storeUnsupportedPlaceholder(
              document.id,
              file.name,
              "gammelt Word-format (.doc) støttes ikke — last opp som .docx eller PDF"
            );

          // ── Plain text ────────────────────────────────────────────────────
          } else {
            const text = bytes.toString("utf-8");
            await embedAndInsertTextChunks(document.id, text, file.name);
          }
        } catch (err) {
          console.error(`Failed to embed file ${file.name}:`, err);
        }
      });
    }
  }
);
