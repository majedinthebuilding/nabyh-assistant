// Checks the JSON body the browser sends to /api/chat.
// Anything coming from the browser can be forged, so the server re-checks every limit here.

import { MAX_ASSISTANT_CHARS, MAX_HISTORY_MESSAGES, MAX_MESSAGE_CHARS } from "./config";

/** One chat message as plain text. This is the only shape the browser may send. */
export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export type ValidationResult =
  | { ok: true; messages: ChatMessage[] }
  | { ok: false; error: string };

export function validateChatRequest(body: unknown): ValidationResult {
  const list = typeof body === "object" && body !== null ? (body as { messages?: unknown }).messages : undefined;
  if (!Array.isArray(list) || list.length === 0) {
    return { ok: false, error: "الطلب غير صالح." };
  }

  // Keep only the most recent messages: a long history costs more tokens on every request.
  const messages: ChatMessage[] = [];
  for (const item of list.slice(-MAX_HISTORY_MESSAGES)) {
    const { role, content } = (item ?? {}) as { role?: unknown; content?: unknown };
    if ((role !== "user" && role !== "assistant") || typeof content !== "string" || content.trim() === "") {
      return { ok: false, error: "الطلب غير صالح." };
    }
    const limit = role === "user" ? MAX_MESSAGE_CHARS : MAX_ASSISTANT_CHARS;
    if (content.length > limit) {
      return { ok: false, error: `الرسالة طويلة. الحد الأقصى ${MAX_MESSAGE_CHARS} حرف.` };
    }
    messages.push({ role, content });
  }

  // The Claude API needs the conversation to start with a user message.
  while (messages.length > 0 && messages[0].role !== "user") messages.shift();

  // The message being answered must come from the user.
  if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
    return { ok: false, error: "الطلب غير صالح." };
  }
  return { ok: true, messages };
}
