"use client";

import { useCallback, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { KnowledgeGraph } from "@/components/knowledge-graph";
import { PaperFeed } from "@/components/paper-feed";
import { ResearchChat } from "@/components/research-chat";
import { DiscoverPanel } from "@/components/discover-panel";
import { Network, FileText, MessageSquare, Sparkles } from "lucide-react";

export default function Home() {
  const [refreshKey, setRefreshKey] = useState(0);

  const handleDiscoverComplete = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <header className="border-b px-6 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <Network className="h-5 w-5 text-primary" />
          <h1 className="text-lg font-semibold tracking-tight">
            ResearchGraph
          </h1>
        </div>
        <p className="text-xs text-muted-foreground font-mono">
          AI Research Agent + Knowledge Graph
        </p>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-h-0 p-4">
        <div className="h-full grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-4">
          {/* Left: Graph + Tabs */}
          <div className="flex flex-col gap-4 min-h-0">
            {/* Knowledge Graph */}
            <div className="flex-1 min-h-[300px]">
              <KnowledgeGraph key={`graph-${refreshKey}`} />
            </div>

            {/* Bottom Tabs: Papers + Discover */}
            <div className="h-[340px] shrink-0">
              <Tabs defaultValue="discover" className="h-full flex flex-col">
                <TabsList className="w-fit">
                  <TabsTrigger value="discover" className="text-xs">
                    <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                    Discover
                  </TabsTrigger>
                  <TabsTrigger value="papers" className="text-xs">
                    <FileText className="h-3.5 w-3.5 mr-1.5" />
                    Papers
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="discover" className="flex-1 min-h-0 mt-2">
                  <DiscoverPanel
                    onDiscoverComplete={handleDiscoverComplete}
                  />
                </TabsContent>
                <TabsContent value="papers" className="flex-1 min-h-0 mt-2">
                  <PaperFeed key={`feed-${refreshKey}`} />
                </TabsContent>
              </Tabs>
            </div>
          </div>

          {/* Right: Chat */}
          <div className="min-h-0">
            <div className="h-full flex flex-col">
              <div className="flex items-center gap-1.5 mb-2 lg:hidden">
                <MessageSquare className="h-3.5 w-3.5" />
                <span className="text-xs font-medium">Chat</span>
              </div>
              <div className="flex-1 min-h-0">
                <ResearchChat />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
