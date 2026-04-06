import { BotMessageSquare, ExternalLink } from "lucide-react";

import { ChatMarkdown } from "./chat-markdown";

interface MessageBubbleProps {
  role: "user" | "assistant";
  content: string;
  isStreaming?: boolean;
}

interface ParsedMessage {
  body: string;
  sources: { index: number; url: string }[];
}

function parseMessage(content: string): ParsedMessage {
  const kilderMatch = content.match(/\nKilder:\n([\s\S]+)$/);
  if (!kilderMatch) return { body: content, sources: [] };

  const body = content.slice(0, content.length - kilderMatch[0].length).trimEnd();
  const sources: { index: number; url: string }[] = [];

  for (const line of kilderMatch[1].split("\n")) {
    const m = line.match(/^\[(\d+)\]\s+(.+)$/);
    if (m) sources.push({ index: parseInt(m[1], 10), url: m[2].trim() });
  }

  return { body, sources };
}

export function MessageBubble({ role, content, isStreaming = false }: MessageBubbleProps) {
  if (role === "user") {
    return (
      <div className="flex justify-end min-w-0">
        <div className="max-w-[75%] min-w-0 break-words bg-brand-200 text-brand-800 px-4 py-3 text-sm leading-relaxed rounded-xl rounded-br-md">
          {content}
        </div>
      </div>
    );
  }

  const { body, sources } = isStreaming ? { body: content, sources: [] } : parseMessage(content);

  return (
    <div className="flex items-start gap-3 min-w-0">
      <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center flex-shrink-0 mt-0.5">
        <BotMessageSquare className="w-4 h-4 text-primary-foreground" />
      </div>
      <div className="max-w-[75%] min-w-0 break-words bg-[var(--color-info-bg)] text-foreground px-4 py-3 text-sm leading-relaxed rounded-xl rounded-bl-md">
        <ChatMarkdown content={body} />

        {isStreaming && (
          <span className="inline-flex ml-1 gap-0.5 items-end">
            <span className="w-1 h-1 rounded-full bg-[var(--color-info-text)] animate-bounce" style={{ animationDelay: "0ms" }} />
            <span className="w-1 h-1 rounded-full bg-[var(--color-info-text)] animate-bounce" style={{ animationDelay: "150ms" }} />
            <span className="w-1 h-1 rounded-full bg-[var(--color-info-text)] animate-bounce" style={{ animationDelay: "300ms" }} />
          </span>
        )}

        {!isStreaming && sources.length > 0 && (
          <div className="mt-3 pt-3">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5">
              Kilder
            </p>
            <ol className="flex flex-col gap-1">
              {sources.map(({ index, url }) => (
                <li key={index} className="flex items-center gap-1.5">
                  <span className="text-xs text-muted-foreground/80 tabular-nums w-5 shrink-0">
                    [{index}]
                  </span>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-brand-700 hover:text-primary truncate transition-colors duration-150"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0" />
                    <span className="truncate">{url}</span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </div>
  );
}
