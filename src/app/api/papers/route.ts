import { NextResponse } from "next/server";
import { getDb } from "@/db";

export async function GET() {
  try {
    const sql = getDb();
    const papers = await sql`
      SELECT id, arxiv_id, title, authors, abstract, url, published_at, created_at
      FROM papers
      ORDER BY published_at DESC
      LIMIT 50
    `;
    return NextResponse.json(papers);
  } catch (err) {
    console.error("Papers API error:", err);
    return NextResponse.json([]);
  }
}
