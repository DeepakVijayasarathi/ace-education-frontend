import { useEffect, useRef, useState, type FormEvent } from "react";
import { Loader2, MessageCircle, SendHorizontal } from "lucide-react";
import { userMessage } from "@/lib/api";
import { chatFromNotes } from "./shared";

/** The WhatsApp lines of a lead's notes, drawn as the chat they came from, with a box to write back. */
export function WhatsAppChat({ name, notes, onSend }: { name: string; notes: string; onSend: (text: string) => Promise<void> }) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const items = chatFromNotes(notes);
  // Newest at the bottom, as in WhatsApp.
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [notes]);
  if (items.length === 0) return null;

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      await onSend(text.trim());
      setText("");
    } catch (err) {
      setError(userMessage(err, "The message was not sent. Please try again."));
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="wa-chat" aria-label="WhatsApp chat">
      <header><MessageCircle size={18} aria-hidden="true" /><b>{name}</b><small>WhatsApp</small></header>
      <div ref={box} tabIndex={0} role="log" aria-label={`Messages with ${name}`}>
        {items.map((m, i) => (
          <div key={i} className="wa-row">
            {m.day !== items[i - 1]?.day && <span className="wa-day">{m.day}</span>}
            {m.from === "event"
              ? <span className={`wa-event${m.strong ? " strong" : m.bad ? " bad" : ""}`}>{m.text} <time>{m.time}</time></span>
              : <p className={`wa-msg ${m.from}`}><span className="sr-only">{m.from === "bot" ? "ACE: " : `${name}: `}</span>{m.text} <time>{m.time}</time></p>}
          </div>
        ))}
      </div>
      {error && <p className="wa-error" role="alert">{error}</p>}
      <form onSubmit={send}>
        <textarea
          aria-label={`Message to ${name}`} placeholder="Type a message" rows={1} maxLength={1000} value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            // Enter sends, Shift+Enter starts a new line; Enter that only confirms a typed word does neither.
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) void send(e);
          }}
        />
        <button type="submit" aria-label="Send message" disabled={sending || !text.trim()}>
          {sending ? <Loader2 size={18} className="animate-spin" /> : <SendHorizontal size={18} />}
        </button>
      </form>
    </section>
  );
}
