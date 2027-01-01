"use client"; // this page runs in the browser (it has state and handles clicks)

import { useEffect, useRef, useState } from "react";
import type { ToolCallRecord } from "@/lib/agent";
import { MAX_HISTORY_MESSAGES, MAX_MESSAGE_CHARS } from "@/lib/config";

/** One bubble in the chat. Assistant bubbles also carry the tools that were used. */
interface UiMessage {
  role: "user" | "assistant";
  content: string;
  toolCalls?: ToolCallRecord[];
}

const SUGGESTIONS = [
  "وش البرامج المتاحة عندكم؟",
  "وش شروط برنامج التدريب التعاوني؟",
  "وش حالة الطلب NB-S-2026-00003؟",
  "What programs do you have for law graduates?",
];

export default function ChatPage() {
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Scroll to the newest message whenever the list changes.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;

    const history: UiMessage[] = [...messages, { role: "user", content }];
    setMessages(history);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      // Send only role + text of the latest messages. The server re-checks all limits.
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history.slice(-MAX_HISTORY_MESSAGES).map(({ role, content }) => ({ role, content })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "صار خطأ. حاول مرة ثانية.");

      setMessages([...history, { role: "assistant", content: data.reply, toolCalls: data.toolCalls }]);
    } catch (err) {
      // The message was not answered: take it out of the chat and put it back in the box.
      setMessages(messages);
      setInput(content);
      setError(err instanceof Error ? err.message : "تعذر الاتصال بالخادم. حاول مرة ثانية.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <header className="header">
        <h1>مساعد نبيه</h1>
        <p className="demo-banner">نسخة تجريبية ببيانات وهمية</p>
      </header>

      <main className="messages" aria-live="polite">
        {messages.length === 0 && (
          <div className="welcome">
            <p>أهلاً! أنا مساعد نبيه. أقدر أساعدك في معرفة برامج المؤسسة ومتابعة حالة طلبك.</p>
            <div className="suggestions">
              {SUGGESTIONS.map((suggestion) => (
                <button key={suggestion} type="button" dir="auto" onClick={() => send(suggestion)}>
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message, index) => (
          <div key={index} className={`message ${message.role}`}>
            {/* dir="auto": Arabic text aligns right, English text aligns left */}
            <div className="bubble" dir="auto">
              {message.content}
            </div>

            {/* Under each reply: one small expandable line per tool that was used */}
            {message.toolCalls?.map((call, callIndex) => (
              <details key={callIndex} className="tool-call">
                <summary>
                  استخدم أداة: <code>{call.name}</code>
                  {call.isError && <span className="tool-error"> (رجّعت خطأ)</span>}
                </summary>
                <div className="tool-label">المدخلات</div>
                <pre dir="ltr">{JSON.stringify(call.input, null, 2)}</pre>
                <div className="tool-label">النتيجة</div>
                <pre dir="ltr">{JSON.stringify(call.output, null, 2)}</pre>
              </details>
            ))}
          </div>
        ))}

        {loading && (
          <div className="message assistant">
            <div className="bubble typing">يكتب…</div>
          </div>
        )}
        <div ref={bottomRef} />
      </main>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <form
        className="composer"
        onSubmit={(event) => {
          event.preventDefault();
          send(input);
        }}
      >
        <input
          type="text"
          dir="auto"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          maxLength={MAX_MESSAGE_CHARS}
          placeholder="اكتب سؤالك هنا…"
          aria-label="رسالتك"
        />
        <span className="counter" dir="ltr">
          {input.length}/{MAX_MESSAGE_CHARS}
        </span>
        <button type="submit" disabled={loading || input.trim() === ""}>
          إرسال
        </button>
      </form>
    </div>
  );
}
