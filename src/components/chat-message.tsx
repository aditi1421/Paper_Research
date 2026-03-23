"use client";

import type { UIMessage } from "ai";
import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";

export function ChatMessage({ message }: { message: UIMessage }) {
  return (
    <Message from={message.role}>
      <MessageContent>
        {message.parts?.map((part, i) => {
          if (part.type === "text") {
            return <MessageResponse key={i}>{part.text}</MessageResponse>;
          }
          // Tool calls show a brief status
          if (part.type.startsWith("tool-")) {
            const toolPart = part as Record<string, unknown>;
            return (
              <div
                key={i}
                className="text-xs text-muted-foreground font-mono bg-muted/50 rounded px-2 py-1"
              >
                Tool: {String(toolPart.toolName ?? "unknown")}
              </div>
            );
          }
          return null;
        })}
      </MessageContent>
    </Message>
  );
}
