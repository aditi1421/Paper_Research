import { streamText, convertToModelMessages, stepCountIs } from "ai";
import type { UIMessage } from "ai";
import { embedText, findSimilarPapers } from "@/lib/embeddings";

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  // Get the last user message for RAG context
  const lastUserMessage = [...messages]
    .reverse()
    .find((m) => m.role === "user");
  const queryText =
    lastUserMessage?.parts?.find((p) => p.type === "text")?.text ?? "";

  // RAG: embed query → find similar papers → build context
  let context = "";
  try {
    if (queryText) {
      const queryEmbedding = await embedText(queryText);
      const similarPapers = await findSimilarPapers(queryEmbedding, 5);

      if (similarPapers.length > 0) {
        context = `\n\nRelevant papers from your research corpus:\n${similarPapers
          .map(
            (p, i) =>
              `[${i + 1}] "${p.title}" (${p.arxiv_id})\nAuthors: ${Array.isArray(p.authors) ? p.authors.join(", ") : p.authors}\nAbstract: ${p.abstract}\nSimilarity: ${Number(p.similarity).toFixed(3)}\n`
          )
          .join("\n")}`;
      }
    }
  } catch (err) {
    console.error("RAG retrieval error:", err);
  }

  const modelMessages = await convertToModelMessages(messages);

  const result = streamText({
    model: "anthropic/claude-sonnet-4.6",
    system: `You are a research assistant that helps users understand and explore academic papers. You have access to a knowledge graph of papers and concepts.

When answering questions, cite specific papers using their arxiv IDs when relevant. Be precise and academic in tone but accessible.${context}`,
    messages: modelMessages,
    stopWhen: stepCountIs(1),
  });

  return result.toUIMessageStreamResponse();
}
