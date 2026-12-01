import type { Json, Tables } from "@/lib/supabase/database.types";
import { getSupabaseClient } from "@/lib/supabase/client";

export type StoredMessage = Tables<"messages">;

function requireClient() {
  const client = getSupabaseClient();
  if (!client) throw new Error("Dramora's Supabase connection is not configured.");
  return client;
}

export async function listMessages(input: {
  ownerId: string;
  conversationId: string;
}): Promise<StoredMessage[]> {
  const { data, error } = await requireClient()
    .from("messages")
    .select("*")
    .eq("owner_id", input.ownerId)
    .eq("conversation_id", input.conversationId)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data;
}

export async function appendUserMessage(input: {
  ownerId: string;
  conversationId: string;
  text: string;
  idempotencyKey: string;
}): Promise<StoredMessage> {
  const { data, error } = await requireClient()
    .from("messages")
    .insert({
      owner_id: input.ownerId,
      conversation_id: input.conversationId,
      role: "user",
      content: [{ type: "text", text: input.text }] as unknown as Json,
      status: "complete",
      idempotency_key: input.idempotencyKey,
    })
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

/**
 * Calls the authenticated Edge Function and reads its SSE stream incrementally.
 * The Edge Function persists the completed assistant message server-side.
 */
export async function requestAssistantResponse(
  input: { conversationId: string; userMessageId: string },
  onDelta: (text: string) => void,
): Promise<void> {
  const client = requireClient();
  const [{ data: sessionData }, url, publishableKey] = await Promise.all([
    client.auth.getSession(),
    Promise.resolve(import.meta.env.VITE_SUPABASE_URL?.trim()),
    Promise.resolve(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()),
  ]);

  const accessToken = sessionData.session?.access_token;
  if (!accessToken) throw new Error("Your session has expired. Sign in again.");
  if (!url || !publishableKey) throw new Error("Dramora's Supabase connection is not configured.");

  const response = await fetch(`${url.replace(/\/$/, "")}/functions/v1/dramora-chat`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      apikey: publishableKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(payload?.error || "Dramora could not complete the request.");
  }
  if (!response.body) throw new Error("Dramora returned an empty response stream.");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;
        let event: { choices?: Array<{ delta?: { content?: unknown } }>; error?: string };
        try {
          event = JSON.parse(payload);
        } catch {
          continue;
        }
        if (event.error) throw new Error(event.error);
        const delta = event.choices?.[0]?.delta?.content;
        if (typeof delta === "string" && delta) onDelta(delta);
      }
    }

    buffer += decoder.decode();
    if (buffer.startsWith("data:")) {
      const payload = buffer.slice(5).trim();
      if (payload && payload !== "[DONE]") {
        const event = JSON.parse(payload) as {
          choices?: Array<{ delta?: { content?: unknown } }>;
          error?: string;
        };
        if (event.error) throw new Error(event.error);
        const delta = event.choices?.[0]?.delta?.content;
        if (typeof delta === "string" && delta) onDelta(delta);
      }
    }
  } finally {
    reader.releaseLock();
  }
}
