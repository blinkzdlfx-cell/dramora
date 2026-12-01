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
 * Invokes the trusted Dramora orchestration function. No browser-side model
 * calls or fabricated assistant responses are used.
 */
export async function requestAssistantResponse(input: {
  conversationId: string;
  userMessageId: string;
}): Promise<void> {
  const { data, error } = await requireClient().functions.invoke("dramora-chat", {
    body: input,
  });

  if (error) throw error;
  if (data?.error) throw new Error(String(data.error));
}
