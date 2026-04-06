import { GoogleGenerativeAI } from "@google/generative-ai";
import { GoogleGenAI, type Part } from "@google/genai";

// ── Chat / generation ─────────────────────────────────────────────────────────
const legacyGenAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY!);

const CHAT_MODEL = process.env.GEMINI_CHAT_MODEL ?? "gemini-2.5-flash";

export const geminiFlash = legacyGenAI.getGenerativeModel({
  model: CHAT_MODEL,
});

// ── Embeddings (new SDK, gemini-embedding-2-preview, 3072 dims) ───────────────
const genAI = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY! });

const EMBEDDING_MODEL = "gemini-embedding-2-preview";

/**
 * Embed a plain-text chunk for storage (indexed document / upload).
 * Uses RETRIEVAL_DOCUMENT taskType so vectors are optimised for passage retrieval.
 */
export async function embedText(text: string): Promise<number[]> {
  return embedParts([{ text }], "RETRIEVAL_DOCUMENT");
}

/**
 * Embed a user chat query for similarity search.
 * Must use RETRIEVAL_QUERY so the vector space is compatible with RETRIEVAL_DOCUMENT.
 */
export async function embedQueryText(text: string): Promise<number[]> {
  return embedParts([{ text }], "RETRIEVAL_QUERY");
}

/**
 * Use Gemini vision to extract visible text from a file (e.g. a scanned PDF
 * or image) when local parsing produces no usable text.
 * Returns null if the model cannot extract text or if the response is empty.
 */
export async function extractTextWithGemini(
  fileBytes: Uint8Array | Buffer,
  mimeType: string
): Promise<string | null> {
  try {
    const model = legacyGenAI.getGenerativeModel({ model: CHAT_MODEL });
    const result = await model.generateContent([
      {
        inlineData: {
          mimeType,
          data: Buffer.from(fileBytes).toString("base64"),
        },
      },
      {
        text: "Extract and return only the plain text visible in this document. Do not add any commentary, headings, or formatting — output the raw text only.",
      },
    ]);
    const text = result.response.text().trim();
    return text.length > 0 ? text : null;
  } catch {
    return null;
  }
}

/**
 * Embed a file for storage — supports PDF, image (PNG/JPEG), audio, video.
 * @param fileBytes - Raw file content as a Buffer / Uint8Array
 * @param mimeType  - MIME type string, e.g. "application/pdf", "image/png"
 * @param title     - Optional title included in the embedding prompt
 */
export async function embedFile(
  fileBytes: Uint8Array | Buffer,
  mimeType: string,
  title?: string
): Promise<number[]> {
  const parts: Part[] = [];

  if (title) {
    parts.push({ text: `${title}\n` });
  }

  parts.push({
    inlineData: {
      mimeType,
      data: Buffer.from(fileBytes).toString("base64"),
    },
  });

  return embedParts(parts, "RETRIEVAL_DOCUMENT");
}

async function embedParts(parts: Part[], taskType?: string): Promise<number[]> {
  const response = await genAI.models.embedContent({
    model: EMBEDDING_MODEL,
    contents: [{ parts }],
    ...(taskType ? { taskType } : {}),
  });

  const embedding = response.embeddings?.[0];
  if (!embedding?.values) {
    throw new Error("No embedding returned from Gemini API");
  }

  return embedding.values;
}
