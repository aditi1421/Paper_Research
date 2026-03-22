# ResearchGraph — Personal AI Research Agent with Knowledge Graph

Status: APPROVED (Eng Review CLEARED)
Date: 2026-03-23

## Problem Statement

Keeping up with research is overwhelming. Thousands of papers published daily on arxiv. Finding the ones relevant to YOUR specific work — clinical ML, NLP, translation, legal tech — takes hours of manual scanning. Existing tools (Semantic Scholar alerts, Google Scholar) give a firehose of titles but no context, no connections, and no understanding of how a new paper relates to what you're actually working on.

## What Makes This Cool

The knowledge graph is the killer feature. Papers and concepts are both nodes. When a new paper drops, you see exactly how it connects to your prior work, what techniques it shares, and whether it contradicts or extends your current approach.

Chat-with-papers lets you ask questions across your entire research corpus with answers grounded in actual papers, with citations.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    NEXT.JS APP ROUTER                    │
│                                                         │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────┐  │
│  │  Dashboard   │  │  Paper Feed  │  │  Chat (RAG)   │  │
│  │  (Graph Viz) │  │  (Ranked)    │  │  (useChat)    │  │
│  │  react-force │  │              │  │  AI Elements  │  │
│  │  -graph      │  │              │  │               │  │
│  └──────┬───────┘  └──────┬───────┘  └──────┬────────┘  │
│         │                 │                  │           │
├─────────┼─────────────────┼──────────────────┼───────────┤
│         ▼                 ▼                  ▼           │
│  ┌──────────────────────────────────────────────────┐   │
│  │              API ROUTES (Server Actions)          │   │
│  │                                                   │   │
│  │  /api/discover  →  Agent (AI SDK Agent class)     │   │
│  │    Tools: arxiv_search, paper_summarize,          │   │
│  │           concept_extract, relevance_score        │   │
│  │                                                   │   │
│  │  /api/chat     →  RAG: embed query → pgvector     │   │
│  │                    similarity → streamText         │   │
│  │                                                   │   │
│  │  /api/graph    →  Read edges table → JSON         │   │
│  └──────────────────────┬────────────────────────────┘   │
│                         │                                │
├─────────────────────────┼────────────────────────────────┤
│                         ▼                                │
│  ┌──────────────────────────────────────────────────┐   │
│  │           NEON POSTGRES (pgvector)                │   │
│  │                                                   │   │
│  │  papers    │ id, arxiv_id, title, authors,        │   │
│  │            │ abstract, url, published_at,         │   │
│  │            │ embedding vector(1536)                │   │
│  │                                                   │   │
│  │  concepts  │ id, name, description,               │   │
│  │            │ embedding vector(1536)                │   │
│  │                                                   │   │
│  │  edges     │ source_type, source_id,              │   │
│  │            │ target_type, target_id, weight        │   │
│  └──────────────────────────────────────────────────┘   │
│                                                         │
│  ┌──────────────────────────────────────────────────┐   │
│  │           AI GATEWAY (OIDC auth)                  │   │
│  │  embeddings: openai/text-embedding-3-small        │   │
│  │  LLM: anthropic/claude-sonnet-4.6                │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

## Tech Stack (Locked In)

| Component | Choice | Why |
|-----------|--------|-----|
| Framework | Next.js App Router | Modern React, SSR, API routes |
| UI | shadcn/ui + Geist fonts, dark mode | Polished, recruiter-impressive |
| Graph viz | react-force-graph | Interactive, performant, beautiful |
| Vector DB | Neon pgvector | Free tier, Vercel Marketplace, serverless |
| XML parsing | fast-xml-parser | 50KB, zero deps, full control |
| AI auth | Vercel AI Gateway + OIDC | No API keys, modern approach |
| AI SDK | AI SDK v6 (Agent class, useChat, streamText) | Tool calling, streaming |
| Embeddings | openai/text-embedding-3-small via AI Gateway | Cost-effective, good quality |
| LLM | anthropic/claude-sonnet-4.6 via AI Gateway | Best reasoning for concept extraction |
| Testing | Vitest | Fast, native ESM, Next.js compatible |
| Deploy | Vercel | Zero-config, optimized |

## Database Schema

```sql
-- Papers from arxiv
CREATE TABLE papers (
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
CREATE TABLE concepts (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  embedding vector(1536),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Graph edges: paper→concept and concept→concept
CREATE TABLE edges (
  id SERIAL PRIMARY KEY,
  source_type TEXT NOT NULL CHECK (source_type IN ('paper', 'concept')),
  source_id INTEGER NOT NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('paper', 'concept')),
  target_id INTEGER NOT NULL,
  weight REAL DEFAULT 1.0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for vector similarity search
CREATE INDEX ON papers USING ivfflat (embedding vector_cosine_ops);
CREATE INDEX ON concepts USING ivfflat (embedding vector_cosine_ops);
```

## Graph Structure

Papers AND concepts are both nodes:
- Paper nodes: title, authors, date
- Concept nodes: "transformer", "clinical NLP", "attention mechanism"
- Edges: paper→concept (this paper uses this technique), concept→concept (related methods)

## Agent Tools

| Tool | Input | Output |
|------|-------|--------|
| arxiv_search | query string, max_results | parsed paper objects |
| paper_summarize | paper abstract | key findings, methods, results |
| concept_extract | paper abstract | structured list of concepts |
| relevance_score | paper embedding, interest embeddings | 0-1 relevance score |

## Build Steps

1. **Scaffold**: Next.js + shadcn/ui + dark mode + Geist fonts
2. **Database**: Neon pgvector setup + schema migration
3. **Arxiv client**: fetch + parse with fast-xml-parser
4. **Embedding pipeline**: embed papers + concepts via AI Gateway
5. **Agent**: AI SDK Agent class with 4 tools
6. **Knowledge graph UI**: react-force-graph with paper + concept nodes
7. **Chat**: useChat + RAG (pgvector similarity → context → streamText)
8. **Polish**: dashboard layout, empty states, error toasts, loading states
9. **Deploy**: Vercel deployment + README with screenshots

## Test Plan (12 core tests, Vitest)

- arxiv fetch: happy path, timeout, empty results
- XML parsing: valid paper, malformed XML
- embedding: happy path, AI Gateway error
- concept extraction: valid abstract, empty abstract
- discover endpoint: papers found, no results
- chat endpoint: relevant papers found, empty corpus
- graph endpoint: returns nodes + edges, empty graph

## NOT In Scope (MVP)

- Multiple paper sources (PubMed, Semantic Scholar) — arxiv only
- User authentication — single-user portfolio demo
- Daily cron job — manual "Discover" button
- User profile/interests config — hardcode interests
- Mobile responsive layout — desktop-first
- Paper PDF viewer — link to arxiv

## TODO (Post-MVP)

- [ ] Add Semantic Scholar and PubMed adapters (PubMed needs API key)
- [ ] Daily cron job for automatic paper discovery
- [ ] User interests config page
- [ ] Mobile responsive layout
