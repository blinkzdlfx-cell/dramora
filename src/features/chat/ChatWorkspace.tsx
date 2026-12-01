import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { getSupabaseClient } from "@/lib/supabase/client";
import {
  appendUserMessage,
  listMessages,
  requestAssistantResponse,
  type StoredMessage,
} from "./messageService";

type ChatWorkspaceProps = {
  ownerId: string;
  conversationId: string;
  conversationTitle: string;
  onBack: () => void;
};

function messageText(message: StoredMessage): string {
  const content = message.content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (part && typeof part === "object" && "text" in part) {
          return String(part.text ?? "");
        }
        return "";
      })
      .filter(Boolean)
      .join("\n");
  }
  if (content && typeof content === "object" && "text" in content) {
    return String(content.text ?? "");
  }
  return typeof content === "string" ? content : "";
}

export function ChatWorkspace({
  ownerId,
  conversationId,
  conversationTitle,
  onBack,
}: ChatWorkspaceProps) {
  const [messages, setMessages] = useState<StoredMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    const rows = await listMessages({ ownerId, conversationId });
    setMessages(rows);
  }, [ownerId, conversationId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    void listMessages({ ownerId, conversationId })
      .then((rows) => {
        if (active) setMessages(rows);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Messages could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    // Realtime is deliberately not required by the initial architecture.
    // Refresh on focus and after sends; persisted Postgres state is authoritative.
    const onFocus = () => {
      void refresh().catch(() => undefined);
    };
    window.addEventListener("focus", onFocus);

    const supabase = getSupabaseClient();
    const channel = supabase?.channel(`conversation-${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        () => {
          void refresh().catch(() => undefined);
        },
      )
      .subscribe();

    return () => {
      active = false;
      window.removeEventListener("focus", onFocus);
      if (channel) void supabase?.removeChannel(channel);
    };
  }, [conversationId, ownerId, refresh]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;

    setSending(true);
    setStreamingText("");
    setError("");
    setDraft("");

    try {
      const saved = await appendUserMessage({
        ownerId,
        conversationId,
        text,
        idempotencyKey: crypto.randomUUID(),
      });
      setMessages((current) =>
        current.some((message) => message.id === saved.id) ? current : [...current, saved],
      );

      try {
        await requestAssistantResponse(
          { conversationId, userMessageId: saved.id },
          (delta) => setStreamingText((current) => current + delta),
        );
        await refresh();
      } catch (cause) {
        await refresh().catch(() => undefined);
        setError(
          cause instanceof Error
            ? `Your message is saved, but Dramora could not complete the response: ${cause.message}`
            : "Your message is saved, but Dramora could not complete the response.",
        );
      }
    } catch (cause) {
      setDraft(text);
      setError(cause instanceof Error ? cause.message : "Your message could not be saved.");
    } finally {
      setSending(false);
      setStreamingText("");
    }
  }

  return (
    <section className="mt-10 overflow-hidden rounded-2xl border border-white/10 bg-[#101012]">
      <header className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-4 sm:px-6">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.18em] text-violet-300">Conversation</p>
          <h2 className="mt-1 truncate text-lg font-semibold text-white">{conversationTitle}</h2>
        </div>
        <Button onClick={onBack} size="sm" variant="outline">Back</Button>
      </header>

      <div aria-live="polite" className="min-h-72 space-y-4 px-4 py-5 sm:px-6">
        {loading ? (
          <p className="text-sm text-zinc-500">Loading saved messages...</p>
        ) : messages.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-base font-medium text-white">Start this conversation</p>
            <p className="mt-2 text-sm text-zinc-500">Messages are saved to your Dramora project.</p>
          </div>
        ) : messages.map((message) => (
          <article
            className={`max-w-[92%] rounded-2xl border px-4 py-3 sm:max-w-[80%] ${
              message.role === "user"
                ? "ml-auto border-violet-300/20 bg-violet-300/[0.08]"
                : "mr-auto border-white/[0.08] bg-white/[0.035]"
            }`}
            key={message.id}
          >
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-zinc-500">
              {message.role === "user" ? "You" : message.role === "assistant" ? "Dramora" : "System"}
            </p>
            <p className="whitespace-pre-wrap break-words text-sm leading-6 text-zinc-200">
              {messageText(message)}
            </p>
            {message.status === "failed" && (
              <p className="mt-2 text-xs text-amber-200">This message has a failed status.</p>
            )}
          </article>
        ))}
        {sending && (
          <article className="mr-auto max-w-[92%] rounded-2xl border border-white/[0.08] bg-white/[0.035] px-4 py-3 sm:max-w-[80%]">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-violet-300">Dramora</p>
            <p className="whitespace-pre-wrap break-words text-sm leading-6 text-zinc-200">
              {streamingText || "Dramora is responding..."}
            </p>
          </article>
        )}
      </div>

      {error && (
        <div className="mx-4 mb-3 rounded-lg border border-amber-300/20 bg-amber-300/[0.06] p-3 text-xs leading-5 text-amber-100 sm:mx-6" role="alert">
          {error}
        </div>
      )}

      <form className="border-t border-white/[0.08] p-4 sm:p-6" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="dramora-message">Message Dramora</label>
        <textarea
          id="dramora-message"
          className="min-h-24 w-full resize-y rounded-xl border border-white/10 bg-black/25 p-3 text-sm leading-6 text-white outline-none placeholder:text-zinc-600 focus:border-violet-300/50"
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Describe what you want to develop..."
          value={draft}
        />
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-xs text-zinc-600">Saved messages remain available when you return.</p>
          <Button disabled={sending || !draft.trim()} type="submit">
            {sending ? "Responding..." : "Send"}
          </Button>
        </div>
      </form>
    </section>
  );
}
