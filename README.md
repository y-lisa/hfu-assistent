# HFU Assistent

A Norwegian chat assistant limited to **Helsestasjon for ungdom (HFU)** for simple health-related questions. A hobby project, it uses Google Gemini 2.5 Flash for streaming replies, optional document RAG (PostgreSQL + pgvector), and optional web search via [Tavily](https://tavily.com/).

## Features

- Streaming chat UI (Next.js App Router)
- Multiple conversations stored in the browser (`localStorage`)
- Knowledge base: upload PDF, `.docx`, or plain text
- Retrieval-augmented answers when embedded chunks exist in the database
- Optional Tavily web results when `TAVILY_API_KEY` is set
- **No personalized medical advice** — the system instruction in `src/app/api/chat/route.ts` states that the assistant must not give personal diagnosis, treatment recommendations, or individualized medical advice, and must refer users to health professionals when appropriate.

### Chat

![HFU Assistent chat view with sidebar and messages](public/docs/screenshots/02_generert-svar.png)

### Populate knowledge base with your own text files

![Upload your own files](public/docs/screenshots/03_kunnskapsbase.png)
![See the chatbot give answers based on your files](public/docs/screenshots/03_kunnskapsbase-svar.png)

### Dark mode and guard against personalized medical advice

![No personalized medical advice](public/docs/screenshots/04_guard-mork-modus.png)

## Tech stack

- App: Next.js 16, React 19, TypeScript
- UI: Tailwind CSS 4, Radix-based components (Shadcn)
- Database: Neon PostgreSQL, Prisma 7, `pgvector` for embeddings 
- Chat LLM: **Google Gemini 2.5 Flash** (`GEMINI_CHAT_MODEL`, default `gemini-2.5-flash`) 
- Embeddings:  `gemini-embedding-2-preview` (3072 dimensions) 
- Uploads: UploadThing 
- Background jobs: Inngest (`embed-upload` on `upload/file.completed`) 
- Web search:  Tavily API (optional) 

## Prerequisites

Bun or Node, Neon (or compatible) Postgres with `vector`, [Google AI Studio](https://aistudio.google.com/) key, [UploadThing](https://uploadthing.com/) token. Optional: Tavily, Inngest keys for production.

## Environment variables

```bash
cp .env.example .env
```

### Required

- `DATABASE_URL` | Neon Postgres **pooled** connection string — used at runtime for queries |
- `DIRECT_URL` | **Direct** (unpooled) connection string — used by Prisma for migrations
- `GOOGLE_API_KEY` | [Google AI Studio](https://aistudio.google.com/) API key for Gemini chat, embeddings, and the medical-advice classifier
- `UPLOADTHING_TOKEN` | [UploadThing](https://uploadthing.com/) secret for document uploads
- `NEXT_PUBLIC_APP_URL` | Public base URL of the app (e.g. `http://localhost:3000` in development)

### Optional

- `TAVILY_API_KEY` | [Tavily](https://tavily.com/) API key — enables web search in chat; omitted means no web search
- `GEMINI_CHAT_MODEL` | Gemini model id for chat (default: `gemini-2.5-flash`)
- `INNGEST_EVENT_KEY` | Inngest event key — **not** needed for local dev when using `bun run inngest:dev`
- `INNGEST_SIGNING_KEY` | Inngest signing key — for production / hosted Inngest

## Setup

```bash
bun install
# configure .env — see table above
bun run db:push
bun run db:generate
```

## Running locally

   ```bash
   bun run dev
   ```

Second terminal (embeddings after upload):

   ```bash
   bun run inngest:dev
   ```

Open [http://localhost:3000](http://localhost:3000). Without Inngest dev, chat works but **upload embedding** does not.

Production: `bun run build` && `bun run start`; set `NEXT_PUBLIC_APP_URL` and wire Inngest to `/api/inngest`.

## API overview

- `POST /api/chat` — Chat with RAG + optional web context; plain-text stream (or fixed refusal if classified as personalized medical advice)
- `GET /api/documents` — List uploaded documents
- `DELETE /api/documents/[id]` — Delete a document and its chunks
- `GET` / `POST` / `PUT /api/inngest` — Inngest endpoint for background functions

## Limitations

- **Not medical advice** — classifier and prompt rules are not a legal guarantee; users should still consult professionals for personal health decisions.
- **Chats** are stored only in the browser (no server-side user accounts).
- **Legacy `.doc`** is not supported for text extraction; use `.docx` or PDF.
- UploadThing accepts several MIME types; the pipeline fully supports PDF, `.docx`, and UTF-8 text. Other types may not embed usefully.
- `GEMINI_CHAT_MODEL` and provider quotas apply (the classifier adds an extra Gemini call per user message when it runs successfully).

## License

Private project (`private: true` in `package.json`).
