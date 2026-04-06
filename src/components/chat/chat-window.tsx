"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn, tealOutlinePillClass } from "@/lib/utils";

import { WELCOME_SUGGESTIONS } from "@/lib/chat-constants";
import { useActiveChat } from "@/contexts/active-chat-context";
import { InputBar } from "./input-bar";
import { MessageBubble } from "./message-bubble";

export function ChatWindow() {
  const { messages, setMessages } = useActiveChat();
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const isWelcomeOnly = messages.length === 1;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (content: string) => {
    const userMessage = {
      id: crypto.randomUUID(),
      role: "user" as const,
      content,
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);

    setIsLoading(true);

    const assistantId = crypto.randomUUID();
    setMessages((prev) => [...prev, { id: assistantId, role: "assistant" as const, content: "" }]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages
            .filter((m) => m.id !== "welcome")
            .map(({ role, content: c }) => ({ role, content: c })),
        }),
      });

      if (!res.ok || !res.body) {
        throw new Error(`Request failed: ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: m.content + chunk } : m
          )
        );
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: "Beklager, det oppstod en feil. Prøv igjen.",
              }
            : m
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="flex flex-col h-full min-h-0">
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden bg-[--color-bg-page]">
          <div className="px-6 py-6 flex flex-col gap-4">
            {messages.map((message, i) => {
              const isLastMessage = i === messages.length - 1;
              const isStreamingThis =
                isLoading && message.role === "assistant" && isLastMessage;

              return (
                <MessageBubble
                  key={message.id}
                  role={message.role}
                  content={message.content}
                  isStreaming={isStreamingThis}
                />
              );
            })}

            {isWelcomeOnly && !isLoading && (
              <div className="mt-2 flex flex-wrap gap-2 justify-center">
                {WELCOME_SUGGESTIONS.map((suggestion) => (
                  <Button
                    key={suggestion}
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSend(suggestion)}
                    className={cn(tealOutlinePillClass, "rounded-full font-normal")}
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        <InputBar onSend={handleSend} isLoading={isLoading} />
      </div>
    </>
  );
}
