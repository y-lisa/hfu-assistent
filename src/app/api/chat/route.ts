import { z } from "zod";
import { embedQueryText, geminiFlash } from "@/lib/gemini";
import {
  isPersonalizedMedicalAdviceRequest,
  PERSONALIZED_MEDICAL_REFUSAL_MESSAGE,
} from "@/lib/personalized-medical-guard";
import { hasChunks, similaritySearch } from "@/lib/prisma";
import { webSearch } from "@/lib/web-search";

function streamPlainText(text: string): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(text));
      controller.close();
    },
  });
}

const bodySchema = z.object({
  messages: z.array(
    z.object({
      role: z.enum(["user", "assistant"]),
      content: z.string(),
    })
  ),
});

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { messages } = parsed.data;
  const lastUserMessage = [...messages].reverse().find((m) => m.role === "user");
  if (!lastUserMessage) {
    return Response.json({ error: "No user message found" }, { status: 400 });
  }

  if (await isPersonalizedMedicalAdviceRequest(lastUserMessage.content)) {
    return new Response(streamPlainText(PERSONALIZED_MEDICAL_REFUSAL_MESSAGE), {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  // Only run RAG if the knowledge base has embedded chunks — skips an
  // embedding API call when no documents have been uploaded yet.
  const [knowledgeBaseHasContent, searchResults] = await Promise.all([
    hasChunks(),
    webSearch(lastUserMessage.content),
  ]);

  let docContext: string | null = null;
  if (knowledgeBaseHasContent) {
    const embedding = await embedQueryText(lastUserMessage.content);
    const chunks = await similaritySearch(embedding);
    if (chunks.length) {
      docContext = chunks.map((c, i) => `[${i + 1}] ${c.content}`).join("\n\n");
    }
  }

  const contextParts: string[] = [];
  if (docContext) contextParts.push(`Opplastede dokumenter:\n${docContext}`);
  if (searchResults) contextParts.push(`Nettsøk-resultater:\n${searchResults}`);

  const context = contextParts.length
    ? contextParts.join("\n\n---\n\n")
    : "Ingen relevant informasjon funnet.";

  const systemPrompt = `Du er en hjelpsom assistent som svarer på enkle helserelaterte spørsmål.
Svar alltid på norsk. Vær presis, vennlig og kortfattet.

Du skal ikke gi personlige medisinske råd, diagnose eller behandlingsanbefalinger for den som spør (eller for en konkret person de beskriver). Hvis brukeren likevel ber om det, forklar kort at du ikke kan vurdere deres situasjon, og henvis til lege eller annet helsepersonell.

Bruk informasjonen nedenfor som primærkilde. Du kan supplere med din egen kunnskap der det er relevant, men marker tydelig hva som kommer fra kildene og hva som er generell kunnskap.

Hvis du bruker én eller flere kilder, avslutter du alltid svaret med en kildeliste i nøyaktig dette formatet (ingen annen tekst etter):
Kilder:
[1] https://...
[2] https://...

Tilgjengelig informasjon:
${context}`;

  const history = messages.slice(0, -1).map((m) => ({
    role: m.role === "assistant" ? ("model" as const) : ("user" as const),
    parts: [{ text: m.content }],
  }));

  // Gemini requires history to start with a user turn
  while (history.length > 0 && history[0].role === "model") {
    history.shift();
  }

  const chat = geminiFlash.startChat({
    history,
    systemInstruction: {
      role: "system",
      parts: [{ text: systemPrompt }],
    },
  });

  const result = await chat.sendMessageStream(lastUserMessage.content);

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      try {
        for await (const chunk of result.stream) {
          const text = chunk.text();
          if (text) controller.enqueue(encoder.encode(text));
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
