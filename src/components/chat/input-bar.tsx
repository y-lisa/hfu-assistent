"use client";

import { ArrowUp } from "lucide-react";
import { type KeyboardEvent, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";

const emptySubscribe = () => () => {};

interface InputBarProps {
  onSend: (message: string) => void;
  isLoading?: boolean;
}

export function InputBar({ onSend, isLoading = false }: InputBarProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  // Avoid SSR/client mismatch on <button disabled>: server omits the attribute when false;
  // defer empty-input disabling until after hydration so first paint matches HTML.
  const sendDisabled = !mounted ? Boolean(isLoading) : !value.trim() || isLoading;

  const resize = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const maxHeight = window.innerHeight * 0.5;
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
    el.style.overflowY = el.scrollHeight > maxHeight ? "auto" : "hidden";
  }, []);

  useEffect(() => {
    resize();
  }, [value, resize]);

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed || isLoading) return;
    onSend(trimmed);
    setValue("");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Enter") return;
    if (e.nativeEvent.isComposing) return;
    if (e.shiftKey) return;
    e.preventDefault();
    handleSend();
  };

  return (
    <div className="border-t border-border bg-background px-6 py-4">
      <div className="flex items-end gap-3 bg-muted rounded-lg px-4 py-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-ring transition-colors duration-150">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Still et spørsmål..."
          disabled={isLoading}
          aria-label="Meldingsfelt"
          rows={1}
          className="flex-1 min-h-0 resize-none border-0 rounded-none px-0 py-0 bg-transparent shadow-none text-sm text-foreground placeholder:text-muted-foreground focus:outline-none leading-relaxed disabled:opacity-60 overflow-hidden"
        />
        <Button
          type="button"
          size="icon-sm"
          onClick={handleSend}
          disabled={sendDisabled}
          aria-label="Send melding"
          className="rounded-full flex-shrink-0"
        >
          {isLoading ? (
            <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
          ) : (
            <ArrowUp className="w-4 h-4" />
          )}
        </Button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground text-center">
        <kbd className="font-mono px-1 py-0.5 bg-muted rounded text-muted-foreground text-xs">
          Enter
        </kbd>{" "}
        for å sende ·{" "}
        <kbd className="font-mono px-1 py-0.5 bg-muted rounded text-muted-foreground text-xs">
          Shift+Enter
        </kbd>{" "}
        for ny linje
      </p>
    </div>
  );
}
