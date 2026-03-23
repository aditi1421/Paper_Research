import { describe, it, expect, vi } from "vitest";

// Mock the AI SDK embed function
vi.mock("ai", () => ({
  embed: vi.fn().mockResolvedValue({
    embedding: new Array(1536).fill(0).map((_, i) => Math.sin(i) * 0.1),
  }),
  embedMany: vi.fn().mockResolvedValue({
    embeddings: [
      new Array(1536).fill(0).map((_, i) => Math.sin(i) * 0.1),
      new Array(1536).fill(0).map((_, i) => Math.cos(i) * 0.1),
    ],
  }),
}));

vi.mock("@ai-sdk/openai", () => ({
  openai: {
    embedding: vi.fn().mockReturnValue("mock-model"),
  },
}));

vi.mock("@/db", () => ({
  getDb: vi.fn(),
}));

describe("embeddings", () => {
  it("embeds text and returns vector", async () => {
    const { embedText } = await import("@/lib/embeddings");
    const result = await embedText("test text");

    expect(result).toHaveLength(1536);
    expect(typeof result[0]).toBe("number");
  });

  it("embeds multiple texts", async () => {
    const { embedTexts } = await import("@/lib/embeddings");
    const results = await embedTexts(["text 1", "text 2"]);

    expect(results).toHaveLength(2);
    expect(results[0]).toHaveLength(1536);
    expect(results[1]).toHaveLength(1536);
  });

  it("returns empty array for empty input", async () => {
    const { embedTexts } = await import("@/lib/embeddings");
    const results = await embedTexts([]);
    expect(results).toEqual([]);
  });

  it("handles embed error gracefully", async () => {
    const { embed } = await import("ai");
    (embed as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error("AI Gateway error")
    );

    const { embedText } = await import("@/lib/embeddings");
    await expect(embedText("test")).rejects.toThrow("AI Gateway error");
  });
});
