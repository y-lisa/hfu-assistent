"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from "react";

import { WELCOME_MESSAGES } from "@/lib/chat-constants";
import type { ChatMessage, ChatSession } from "@/lib/chat-types";

const STORAGE_KEY = "hfu-assistent-chats";

interface State {
  chats: ChatSession[];
  activeId: string | null;
  draftMessages: ChatMessage[];
}

type Action =
  | {
      type: "SET_MESSAGES";
      updater: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[]);
    }
  | { type: "NEW_CHAT" }
  | { type: "OPEN_CHAT"; id: string }
  | { type: "DELETE_CHAT"; id: string }
  | { type: "HYDRATE"; chats: ChatSession[]; activeId: string | null };

function deriveTitle(messages: ChatMessage[]): string {
  const firstUser = messages.find((m) => m.role === "user" && m.id !== "welcome");
  const raw = firstUser?.content?.trim() ?? "Ny samtale";
  return raw.length > 80 ? `${raw.slice(0, 77)}…` : raw;
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "SET_MESSAGES": {
      const current: ChatMessage[] = state.activeId
        ? (state.chats.find((c) => c.id === state.activeId)?.messages ?? WELCOME_MESSAGES)
        : state.draftMessages;

      const next =
        typeof action.updater === "function" ? action.updater(current) : action.updater;

      if (!state.activeId) {
        if (next.length <= 1) {
          return { ...state, draftMessages: next };
        }
        const id = crypto.randomUUID();
        const title = deriveTitle(next);
        return {
          chats: [{ id, title, messages: next, updatedAt: Date.now() }, ...state.chats],
          activeId: id,
          draftMessages: WELCOME_MESSAGES,
        };
      }

      return {
        ...state,
        chats: state.chats.map((c) =>
          c.id === state.activeId
            ? { ...c, messages: next, title: deriveTitle(next), updatedAt: Date.now() }
            : c
        ),
      };
    }
    case "NEW_CHAT":
      return { ...state, activeId: null, draftMessages: WELCOME_MESSAGES };
    case "OPEN_CHAT":
      return {
        ...state,
        activeId: action.id,
      };
    case "DELETE_CHAT": {
      const remaining = state.chats.filter((c) => c.id !== action.id);
      const nextActiveId = state.activeId === action.id ? null : state.activeId;
      return {
        ...state,
        chats: remaining,
        activeId: nextActiveId,
      };
    }
    case "HYDRATE":
      return {
        chats: action.chats,
        activeId: action.activeId,
        draftMessages: WELCOME_MESSAGES,
      };
    default:
      return state;
  }
}

const initialState: State = {
  chats: [],
  activeId: null,
  draftMessages: WELCOME_MESSAGES,
};

interface ActiveChatContextValue {
  messages: ChatMessage[];
  setMessages: (updater: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => void;
  chats: ChatSession[];
  activeChatId: string | null;
  /** Sorted by most recently updated first */
  chatsSorted: ChatSession[];
  newChat: () => void;
  openChat: (id: string) => void;
  deleteChat: (id: string) => void;
  hydrated: boolean;
}

const ActiveChatContext = createContext<ActiveChatContextValue | null>(null);

export function useActiveChat(): ActiveChatContextValue {
  const ctx = useContext(ActiveChatContext);
  if (!ctx) {
    throw new Error("useActiveChat must be used within ActiveChatProvider");
  }
  return ctx;
}

export function ActiveChatProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { chats?: unknown; activeId?: unknown };
        const chats = Array.isArray(parsed.chats)
          ? (parsed.chats as ChatSession[]).filter(
              (c) =>
                c &&
                typeof c.id === "string" &&
                Array.isArray(c.messages) &&
                c.messages.length > 0
            )
          : [];
        const activeId =
          typeof parsed.activeId === "string" && chats.some((c) => c.id === parsed.activeId)
            ? parsed.activeId
            : null;
        dispatch({ type: "HYDRATE", chats, activeId });
      }
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ chats: state.chats, activeId: state.activeId })
      );
    } catch {
      /* ignore */
    }
  }, [state.chats, state.activeId, hydrated]);

  const messages = useMemo(() => {
    if (!state.activeId) return state.draftMessages;
    const hit = state.chats.find((c) => c.id === state.activeId);
    return hit?.messages ?? WELCOME_MESSAGES;
  }, [state.activeId, state.chats, state.draftMessages]);

  const setMessages = useCallback(
    (updater: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => {
      dispatch({ type: "SET_MESSAGES", updater });
    },
    []
  );

  const newChat = useCallback(() => {
    dispatch({ type: "NEW_CHAT" });
  }, []);

  const openChat = useCallback((id: string) => {
    dispatch({ type: "OPEN_CHAT", id });
  }, []);

  const deleteChat = useCallback((id: string) => {
    dispatch({ type: "DELETE_CHAT", id });
  }, []);

  const chatsSorted = useMemo(
    () => [...state.chats].sort((a, b) => b.updatedAt - a.updatedAt),
    [state.chats]
  );

  const value = useMemo<ActiveChatContextValue>(
    () => ({
      messages,
      setMessages,
      chats: state.chats,
      activeChatId: state.activeId,
      chatsSorted,
      newChat,
      openChat,
      deleteChat,
      hydrated,
    }),
    [messages, setMessages, state.chats, state.activeId, chatsSorted, newChat, openChat, deleteChat, hydrated]
  );

  return <ActiveChatContext.Provider value={value}>{children}</ActiveChatContext.Provider>;
}
