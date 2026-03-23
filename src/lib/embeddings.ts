import { embed, embedMany } from "ai";
import { openai } from "@ai-sdk/openai";
import { getDb } from "@/db";

const embeddingModel = openai.embedding("text-embedding-3-small");

export async function embedText(text: string): Promise<number[]> {
  const { embedding } = await embed({
    model: embeddingModel,
    value: text,
  });
  return embedding;
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const { embeddings } = await embedMany({
    model: embeddingModel,
    values: texts,
  });
  return embeddings;
}

export async function embedAndStorePaper(paper: {
  id: number;
  title: string;
  abstract: string;
}) {
  const embedding = await embedText(`${paper.title}\n\n${paper.abstract}`);
  const sql = getDb();
  await sql`
    UPDATE papers SET embedding = ${JSON.stringify(embedding)}::vector
    WHERE id = ${paper.id}
  `;
  return embedding;
}

export async function embedAndStoreConcept(concept: {
  id: number;
  name: string;
  description: string | null;
}) {
  const text = concept.description
    ? `${concept.name}: ${concept.description}`
    : concept.name;
  const embedding = await embedText(text);
  const sql = getDb();
  await sql`
    UPDATE concepts SET embedding = ${JSON.stringify(embedding)}::vector
    WHERE id = ${concept.id}
  `;
  return embedding;
}

export async function findSimilarPapers(
  queryEmbedding: number[],
  limit: number = 5
) {
  const sql = getDb();
  const results = await sql`
    SELECT id, arxiv_id, title, authors, abstract, url, published_at,
           1 - (embedding <=> ${JSON.stringify(queryEmbedding)}::vector) AS similarity
    FROM papers
    WHERE embedding IS NOT NULL
    ORDER BY embedding <=> ${JSON.stringify(queryEmbedding)}::vector
    LIMIT ${limit}
  `;
  return results;
}
