import { describe, it, expect, vi } from "vitest";
import { parseArxivResponse, searchArxiv } from "@/lib/arxiv";

const VALID_ARXIV_XML = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <id>http://arxiv.org/abs/2401.12345v1</id>
    <title>A Novel Approach to Clinical NLP</title>
    <summary>We present a new method for clinical text analysis using transformers.</summary>
    <published>2024-01-15T00:00:00Z</published>
    <author><name>Jane Smith</name></author>
    <author><name>John Doe</name></author>
  </entry>
  <entry>
    <id>http://arxiv.org/abs/2401.67890v2</id>
    <title>Attention Mechanisms Revisited</title>
    <summary>This paper revisits attention in the context of long documents.</summary>
    <published>2024-01-14T00:00:00Z</published>
    <author><name>Alice Chen</name></author>
  </entry>
</feed>`;

const EMPTY_ARXIV_XML = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
</feed>`;

const MALFORMED_XML = `<?xml version="1.0"?>
<feed><entry><id>http://arxiv.org/abs/123</id>
<title>Broken`;

describe("arxiv", () => {
  describe("parseArxivResponse", () => {
    it("parses valid papers from XML", () => {
      const papers = parseArxivResponse(VALID_ARXIV_XML);

      expect(papers).toHaveLength(2);
      expect(papers[0].arxiv_id).toBe("2401.12345");
      expect(papers[0].title).toBe("A Novel Approach to Clinical NLP");
      expect(papers[0].authors).toEqual(["Jane Smith", "John Doe"]);
      expect(papers[0].abstract).toContain("clinical text analysis");
      expect(papers[0].url).toBe("http://arxiv.org/abs/2401.12345v1");
      expect(papers[0].published_at).toBe("2024-01-15T00:00:00Z");

      expect(papers[1].arxiv_id).toBe("2401.67890");
      expect(papers[1].authors).toEqual(["Alice Chen"]);
    });

    it("returns empty array for empty results", () => {
      const papers = parseArxivResponse(EMPTY_ARXIV_XML);
      expect(papers).toEqual([]);
    });

    it("handles malformed XML gracefully", () => {
      // fast-xml-parser may partially parse or throw
      expect(() => parseArxivResponse(MALFORMED_XML)).not.toThrow();
    });
  });

  describe("searchArxiv", () => {
    it("fetches papers from arxiv API", async () => {
      const mockXml = VALID_ARXIV_XML;
      vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
        new Response(mockXml, { status: 200 })
      );

      const papers = await searchArxiv("clinical NLP", 2);
      expect(papers).toHaveLength(2);
      expect(papers[0].title).toBe("A Novel Approach to Clinical NLP");
    });

    it("throws on API error", async () => {
      vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
        new Response("", { status: 500 })
      );

      await expect(searchArxiv("test")).rejects.toThrow("Arxiv API error: 500");
    });

    it("handles timeout", async () => {
      vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(
        new DOMException("The operation was aborted", "AbortError")
      );

      await expect(searchArxiv("test")).rejects.toThrow();
    });
  });
});
