import { streamText, convertToModelMessages, stepCountIs } from "ai";
import type { UIMessage } from "ai";
import { RESEARCH_AGENT_SYSTEM, RESEARCH_AGENT_TOOLS } from "@/lib/agent";
import { storePaperAndConcepts } from "@/lib/agent";
import { embedAndStorePaper, embedAndStoreConcept } from "@/lib/embeddings";
import { getDb } from "@/db";

export async function POST(req: Request) {
  const { messages, query }: { messages?: UIMessage[]; query?: string } =
    await req.json();

  const uiMessages: UIMessage[] = messages ?? [
    {
      id: crypto.randomUUID(),
      role: "user",
      parts: [{ type: "text", text: query ?? "Find recent ML papers" }],
    },
  ];

  const modelMessages = await convertToModelMessages(uiMessages);

  const result = streamText({
    model: "anthropic/claude-sonnet-4.6",
    system: RESEARCH_AGENT_SYSTEM,
    messages: modelMessages,
    tools: RESEARCH_AGENT_TOOLS,
    stopWhen: stepCountIs(10),
    onFinish: async ({ steps }) => {
      try {
        for (const step of steps) {
          for (const toolResult of step.toolResults) {
            if (toolResult.toolName === "arxiv_search") {
              const output = toolResult.output as Array<{
                arxiv_id: string;
                title: string;
                authors: string[];
                abstract: string;
                url: string;
                published_at: string;
              }>;
              if (Array.isArray(output)) {
                for (const paper of output) {
                  if (paper.arxiv_id) {
                    const paperId = await storePaperAndConcepts(paper, []);
                    await embedAndStorePaper({
                      id: paperId,
                      title: paper.title,
                      abstract: paper.abstract,
                    });
                  }
                }
              }
            }

            if (toolResult.toolName === "concept_extract") {
              const output = toolResult.output as {
                concepts: { name: string; description: string }[];
              };
              if (output?.concepts) {
                const sql = getDb();
                for (const concept of output.concepts) {
                  const [inserted] = await sql`
                    INSERT INTO concepts (name, description)
                    VALUES (${concept.name.toLowerCase()}, ${concept.description})
                    ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description
                    RETURNING id
                  `;
                  await embedAndStoreConcept({
                    id: inserted.id,
                    name: concept.name,
                    description: concept.description,
                  });
                }
              }
            }
          }
        }
      } catch (err) {
        console.error("Error storing agent results:", err);
      }
    },
  });

  return result.toUIMessageStreamResponse();
}
