"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { GraphData, GraphNode } from "@/db/types";

const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), {
  ssr: false,
});

interface GraphNodeWithCoords extends GraphNode {
  x?: number;
  y?: number;
}

export function KnowledgeGraph() {
  const [data, setData] = useState<GraphData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<GraphNodeWithCoords | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 600, height: 400 });

  const fetchGraph = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/graph");
      const graphData: GraphData = await res.json();
      setData(graphData);
    } catch (err) {
      console.error("Failed to fetch graph:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGraph();
  }, [fetchGraph]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      setDimensions({ width, height: Math.max(height, 300) });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const graphData = data
    ? {
        nodes: data.nodes.map((n) => ({ ...n })),
        links: data.edges.map((e) => ({
          source: e.source,
          target: e.target,
          weight: e.weight,
        })),
      }
    : { nodes: [], links: [] };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const nodeColor = (node: any) => {
    if (selected?.id === node.id) return "#f59e0b";
    return node.type === "paper" ? "#3b82f6" : "#10b981";
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const nodeLabel = (node: any) => {
    return node.label ?? "";
  };

  if (loading) {
    return (
      <Card className="h-full">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">Knowledge Graph</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[300px] w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!data || data.nodes.length === 0) {
    return (
      <Card className="h-full">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">Knowledge Graph</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-[300px]">
          <p className="text-sm text-muted-foreground">
            No papers yet. Click &quot;Discover&quot; to find papers and build
            your graph.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">Knowledge Graph</CardTitle>
          <div className="flex gap-2">
            <Badge variant="outline" className="text-xs">
              <span
                className="inline-block w-2 h-2 rounded-full mr-1"
                style={{ backgroundColor: "#3b82f6" }}
              />
              Papers ({data.nodes.filter((n) => n.type === "paper").length})
            </Badge>
            <Badge variant="outline" className="text-xs">
              <span
                className="inline-block w-2 h-2 rounded-full mr-1"
                style={{ backgroundColor: "#10b981" }}
              />
              Concepts ({data.nodes.filter((n) => n.type === "concept").length})
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 relative" ref={containerRef}>
        <ForceGraph2D
          width={dimensions.width}
          height={dimensions.height}
          graphData={graphData}
          nodeColor={nodeColor}
          nodeLabel={nodeLabel}
          nodeRelSize={6}
          linkColor={() => "rgba(255,255,255,0.15)"}
          linkWidth={(link) => (link.weight as number) || 1}
          backgroundColor="transparent"
          onNodeClick={(node) => setSelected(node as GraphNodeWithCoords)}
          nodeCanvasObject={(node, ctx, globalScale) => {
            const n = node as GraphNodeWithCoords;
            const fontSize = 11 / globalScale;
            const r = n.type === "paper" ? 5 : 4;
            const x = n.x ?? 0;
            const y = n.y ?? 0;

            // Node circle
            ctx.beginPath();
            ctx.arc(x, y, r, 0, 2 * Math.PI);
            ctx.fillStyle = nodeColor(n);
            ctx.fill();

            // Label
            if (globalScale > 0.8) {
              ctx.font = `${fontSize}px sans-serif`;
              ctx.fillStyle = "rgba(255,255,255,0.85)";
              ctx.textAlign = "center";
              ctx.textBaseline = "top";
              const label =
                n.label.length > 30
                  ? n.label.slice(0, 30) + "..."
                  : n.label;
              ctx.fillText(label, x, y + r + 2);
            }
          }}
        />
        {selected && (
          <div className="absolute bottom-2 left-2 right-2 bg-card border rounded-lg p-3 text-xs">
            <div className="flex items-center gap-2 mb-1">
              <Badge
                variant={selected.type === "paper" ? "default" : "secondary"}
              >
                {selected.type}
              </Badge>
              <span className="font-medium truncate">{selected.label}</span>
            </div>
            {selected.metadata?.authors ? (
              <p className="text-muted-foreground truncate">
                {(selected.metadata.authors as string[]).join(", ")}
              </p>
            ) : null}
            {selected.metadata?.description ? (
              <p className="text-muted-foreground">
                {selected.metadata.description as React.ReactNode}
              </p>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
