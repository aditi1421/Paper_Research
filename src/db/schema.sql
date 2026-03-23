-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Papers from arxiv
CREATE TABLE IF NOT EXISTS papers (
  id SERIAL PRIMARY KEY,
  arxiv_id TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  authors TEXT[] NOT NULL,
  abstract TEXT NOT NULL,
  url TEXT NOT NULL,
  published_at TIMESTAMPTZ NOT NULL,
  embedding vector(1536),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Extracted concepts (topics, methods, techniques)
CREATE TABLE IF NOT EXISTS concepts (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  embedding vector(1536),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Graph edges: paper→concept and concept→concept
CREATE TABLE IF NOT EXISTS edges (
  id SERIAL PRIMARY KEY,
  source_type TEXT NOT NULL CHECK (source_type IN ('paper', 'concept')),
  source_id INTEGER NOT NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('paper', 'concept')),
  target_id INTEGER NOT NULL,
  weight REAL DEFAULT 1.0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for vector similarity search
-- IVFFlat requires rows to exist first, so use HNSW which works on empty tables
CREATE INDEX IF NOT EXISTS papers_embedding_idx ON papers USING hnsw (embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS concepts_embedding_idx ON concepts USING hnsw (embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS edges_source_idx ON edges (source_type, source_id);
CREATE INDEX IF NOT EXISTS edges_target_idx ON edges (target_type, target_id);
