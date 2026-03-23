import { XMLParser } from "fast-xml-parser";

const ARXIV_API_BASE = "https://export.arxiv.org/api/query";

export interface ArxivPaper {
  arxiv_id: string;
  title: string;
  authors: string[];
  abstract: string;
  url: string;
  published_at: string;
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  isArray: (name) => name === "entry" || name === "author",
});

export async function searchArxiv(
  query: string,
  maxResults: number = 10
): Promise<ArxivPaper[]> {
  const params = new URLSearchParams({
    search_query: query,
    start: "0",
    max_results: String(maxResults),
    sortBy: "submittedDate",
    sortOrder: "descending",
  });

  const response = await fetch(`${ARXIV_API_BASE}?${params}`, {
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(`Arxiv API error: ${response.status}`);
  }

  const xml = await response.text();
  return parseArxivResponse(xml);
}

export function parseArxivResponse(xml: string): ArxivPaper[] {
  const parsed = parser.parse(xml);
  const feed = parsed.feed;

  if (!feed?.entry) {
    return [];
  }

  const entries = Array.isArray(feed.entry) ? feed.entry : [feed.entry];

  return entries.map((entry: Record<string, unknown>) => {
    const authors = Array.isArray(entry.author)
      ? entry.author.map((a: Record<string, string>) => a.name)
      : [(entry.author as Record<string, string>)?.name ?? "Unknown"];

    const id = String(entry.id ?? "");
    const arxivId = id.replace("http://arxiv.org/abs/", "").replace(/v\d+$/, "");

    return {
      arxiv_id: arxivId,
      title: String(entry.title ?? "").replace(/\s+/g, " ").trim(),
      authors,
      abstract: String(entry.summary ?? "").replace(/\s+/g, " ").trim(),
      url: id,
      published_at: String(entry.published ?? new Date().toISOString()),
    };
  });
}
