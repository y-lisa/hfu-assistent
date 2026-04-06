import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@prisma/client";

function createPrismaClient() {
  const adapter = new PrismaNeon({
    connectionString: process.env.DATABASE_URL!,
  });
  return new PrismaClient({ adapter, log: ["query"] });
}

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export async function hasChunks(): Promise<boolean> {
  const result = await prisma.$queryRaw<[{ count: bigint }]>`
    SELECT COUNT(*)::bigint FROM "Chunk" WHERE embedding IS NOT NULL LIMIT 1
  `;
  return result[0].count > BigInt(0);
}

export async function similaritySearch(
  embedding: number[],
  limit = 10,
  minSimilarity = 0.5
) {
  const vector = JSON.stringify(embedding);
  const results = await prisma.$queryRawUnsafe<
    { id: string; content: string; documentId: string; similarity: number }[]
  >(
    `SELECT id, content, "documentId",
      1 - (embedding <=> $1::vector) AS similarity
     FROM "Chunk"
     WHERE embedding IS NOT NULL
       AND 1 - (embedding <=> $1::vector) >= $3
     ORDER BY embedding <=> $1::vector
     LIMIT $2`,
    vector,
    limit,
    minSimilarity
  );
  return results;
}
