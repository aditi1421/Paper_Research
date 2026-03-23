export interface Paper {
  id: number;
  arxiv_id: string;
  title: string;
  authors: string[];
  abstract: string;
  url: string;
  published_at: string;
  embedding?: number[];
  created_at: string;
}

export interface Concept {
  id: number;
  name: string;
  description: string | null;
  embedding?: number[];
  created_at: string;
}

export interface Edge {
  id: number;
  source_type: "paper" | "concept";
  source_id: number;
  target_type: "paper" | "concept";
  target_id: number;
  weight: number;
  created_at: string;
}

export interface GraphNode {
  id: string;
  type: "paper" | "concept";
  label: string;
  metadata?: Record<string, unknown>;
}

export interface GraphEdge {
  source: string;
  target: string;
  weight: number;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}
