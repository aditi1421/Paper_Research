import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock database
const mockSql = vi.fn();
vi.mock("@/db", () => ({
  getDb: () => mockSql,
}));

describe("API endpoints", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/graph", () => {
    it("returns nodes and edges", async () => {
      mockSql.mockResolvedValueOnce([
        {
          id: 1,
          arxiv_id: "2401.12345",
          title: "Test Paper",
          authors: ["Author"],
          published_at: "2024-01-15",
        },
      ]);
      mockSql.mockResolvedValueOnce([
        { id: 1, name: "nlp", description: "Natural Language Processing" },
      ]);
      mockSql.mockResolvedValueOnce([
        {
          source_type: "paper",
          source_id: 1,
          target_type: "concept",
          target_id: 1,
          weight: 1.0,
        },
      ]);

      const { GET } = await import("@/app/api/graph/route");
      const response = await GET();
      const data = await response.json();

      expect(data.nodes).toHaveLength(2);
      expect(data.nodes[0].type).toBe("paper");
      expect(data.nodes[1].type).toBe("concept");
      expect(data.edges).toHaveLength(1);
      expect(data.edges[0].source).toBe("paper-1");
      expect(data.edges[0].target).toBe("concept-1");
    });

    it("returns empty graph when no data", async () => {
      mockSql.mockResolvedValueOnce([]);
      mockSql.mockResolvedValueOnce([]);
      mockSql.mockResolvedValueOnce([]);

      const { GET } = await import("@/app/api/graph/route");
      const response = await GET();
      const data = await response.json();

      expect(data.nodes).toEqual([]);
      expect(data.edges).toEqual([]);
    });
  });

  describe("GET /api/papers", () => {
    it("returns papers list", async () => {
      mockSql.mockResolvedValueOnce([
        {
          id: 1,
          arxiv_id: "2401.12345",
          title: "Test Paper",
          authors: ["Author"],
          abstract: "Abstract text",
          url: "http://arxiv.org/abs/2401.12345",
          published_at: "2024-01-15",
          created_at: "2024-01-15",
        },
      ]);

      const { GET } = await import("@/app/api/papers/route");
      const response = await GET();
      const data = await response.json();

      expect(data).toHaveLength(1);
      expect(data[0].arxiv_id).toBe("2401.12345");
    });

    it("returns empty array when no papers", async () => {
      mockSql.mockResolvedValueOnce([]);

      const { GET } = await import("@/app/api/papers/route");
      const response = await GET();
      const data = await response.json();

      expect(data).toEqual([]);
    });
  });
});
