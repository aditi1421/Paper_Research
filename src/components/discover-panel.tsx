"use client";

import { useChat } from "@ai-sdk/react";
import { useState } from "react";
import { DefaultChatTransport } from "ai";
import { Conversation } from "@/components/ai-elements/conversation";
import { ChatMessage } from "@/components/chat-message";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sparkles, Loader2 } from "lucide-react";

export function DiscoverPanel({
  onDiscoverComplete,
}: {
  onDiscoverComplete?: () => void;
}) {
  const [query, setQuery] = useState("");

  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({ api: "/api/discover" }),
    onFinish: () => {
      onDiscoverComplete?.();
    },
  });

  const isLoading = status === "streaming" || status === "submitted";

  const handleDiscover = (e: React.FormEvent) => {
    e.preventDefault();
    const searchQuery = query.trim() || "recent advances in machine learning";
    sendMessage({
      text: `Find and analyze recent papers about: ${searchQuery}. Search arxiv, extract concepts from the most relevant papers, and score their relevance.`,
    });
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium">Discover Papers</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col min-h-0">
        <form onSubmit={handleDiscover} className="flex gap-2 mb-3">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. clinical NLP, transformer architectures..."
            className="text-sm"
          />
          <Button type="submit" disabled={isLoading} size="sm">
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span className="ml-1.5">Discover</span>
          </Button>
        </form>
        <div className="flex-1 min-h-0 overflow-hidden">
          {messages.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <p className="text-sm text-muted-foreground text-center">
                Enter a research topic and click Discover.
                <br />
                The AI agent will search arxiv, extract concepts,
                <br />
                and build your knowledge graph.
              </p>
            </div>
          ) : (
            <Conversation>
              {messages.map((message) => (
                <ChatMessage key={message.id} message={message} />
              ))}
            </Conversation>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
