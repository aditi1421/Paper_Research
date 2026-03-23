import { NextResponse } from "next/server";
import { getDb } from "@/db";
import type { GraphData, GraphNode, GraphEdge } from "@/db/types";

export async function GET() {
  try {
    const sql = getDb();

    const papers = await sql`
      SELECT id, arxiv_id, title, authors, published_at FROM papers
    `;

    const concepts = await sql`
      SELECT id, name, description FROM concepts
    `;

    const dbEdges = await sql`
      SELECT source_type, source_id, target_type, target_id, weight FROM edges
    `;

    const nodes: GraphNode[] = [
      ...papers.map((p) => ({
        id: `paper-${p.id}`,
        type: "paper" as const,
        label: p.title,
        metadata: {
          arxiv_id: p.arxiv_id,
          authors: p.authors,
          published_at: p.published_at,
        },
      })),
      ...concepts.map((c) => ({
        id: `concept-${c.id}`,
        type: "concept" as const,
        label: c.name,
        metadata: {
          description: c.description,
        },
      })),
    ];

    const edges: GraphEdge[] = dbEdges.map((e) => ({
      source: `${e.source_type}-${e.source_id}`,
      target: `${e.target_type}-${e.target_id}`,
      weight: e.weight,
    }));

    const data: GraphData = { nodes, edges };
    return NextResponse.json(data);
  } catch (err) {
    console.error("Graph API error:", err);
    return NextResponse.json({ nodes: [], edges: [] });
  }
}
