import type { ChatMessage } from "./chat-types";

export const WELCOME_MESSAGES: ChatMessage[] = [
  {
    id: "welcome",
    role: "assistant",
    content:
      "Hei! Jeg er HFU Assistent og kan hjelpe deg med spørsmål. Hva lurer du på?",
  },
];

export const WELCOME_SUGGESTIONS = [
  "Hva koster p-piller?",
  "Hva kan HFU hjelpe meg med?",
  "Når er HFU åpen?",
];
