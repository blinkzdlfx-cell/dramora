import { createClient } from "npm:@supabase/supabase-js@2";

const MODEL_ID = "@cf/google/gemma-4-26b-a4b-it";
const MAX_CONTEXT_MESSAGES = 16;
const MAX_TOTAL_CONTEXT_CHARS = 32_000;
const MAX_OUTPUT_TOKENS = 1_200;
const REQUEST_TIMEOUT_MS = 45_000;

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("DRAMORA_APP_ORIGIN") ?? "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

type MessageRow = {
  id: string;
  role: string;
  content: unknown;
  created_at: string;
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function textFromContent(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map((part) => {
      if (part && typeof part === "object" && "text" in part) {
        return String((part as { text?: unknown }).text ?? "");
      }
      return "";
    }).filter(Boolean).join("\n");
  }
  if (content && typeof content === "object" && "text" in content) {
    return String((content as { text?: unknown }).text ?? "");
  }
  return "";
}

function parseSseDelta(line: string): string {
  if (!line.startsWith("data:")) return "";
  const payload = line.slice(5).trim();
  if (!payload || payload === "[DONE]") return "";
  try {
    const event = JSON.parse(payload);
    const delta = event?.choices?.[0]?.delta?.content;
    return typeof delta === "string" ? delta : "";
  } catch {
    return "";
  }
}

function safeErrorMessage(status: number): string {
  if (status === 429) return "Dramora's approved free AI quota is currently exhausted. AI actions are paused; saved work remains available.";
  if (status === 503 || status === 529) return "The approved AI model is temporarily at capacity. Try again later.";
  return "The approved AI provider could not complete this request.";
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);

  const authorization = request.headers.get("Authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return jsonResponse({ error: "Authentication is required." }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse({ error: "Dramora's server-side database configuration is incomplete." }, 503);
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  const user = authData.user;
  if (authError || !user) return jsonResponse({ error: "Your session is invalid or expired." }, 401);

  let body: { conversationId?: unknown; userMessageId?: unknown };
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "The request body must be valid JSON." }, 400);
  }

  const conversationId = typeof body.conversationId === "string" ? body.conversationId : "";
  const userMessageId = typeof body.userMessageId === "string" ? body.userMessageId : "";
  if (!conversationId || !userMessageId) {
    return jsonResponse({ error: "conversationId and userMessageId are required." }, 400);
  }

  // Fail closed until the owner verifies that this Cloudflare account is on
  // Workers Free and has no paid billing/credits enabled.
  if (Deno.env.get("DRAMORA_AI_ENABLED") !== "true" ||
      Deno.env.get("DRAMORA_CLOUDFLARE_FREE_TIER_CONFIRMED") !== "true") {
    return jsonResponse({
      error: "AI is not enabled. Verify the Cloudflare Workers Free account and configure the approved secrets first.",
    }, 503);
  }

  const accountId = Deno.env.get("CLOUDFLARE_ACCOUNT_ID");
  const apiToken = Deno.env.get("CLOUDFLARE_API_TOKEN");
  if (!accountId || !apiToken) {
    return jsonResponse({ error: "The approved AI provider credentials are not configured." }, 503);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: conversation, error: conversationError } = await admin
    .from("conversations")
    .select("id, owner_id, project_id, title")
    .eq("id", conversationId)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (conversationError || !conversation) {
    return jsonResponse({ error: "Conversation not found or access denied." }, 404);
  }

  const { data: project, error: projectError } = await admin
    .from("projects")
    .select("id, title, studio")
    .eq("id", conversation.project_id)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (projectError || !project) {
    return jsonResponse({ error: "Project not found or access denied." }, 404);
  }

  const { data: sourceMessage, error: sourceError } = await admin
    .from("messages")
    .select("id, role, content, created_at")
    .eq("id", userMessageId)
    .eq("conversation_id", conversationId)
    .eq("owner_id", user.id)
    .eq("role", "user")
    .maybeSingle();

  if (sourceError || !sourceMessage) {
    return jsonResponse({ error: "The source user message was not found." }, 404);
  }

  const { data: priorReply } = await admin
    .from("messages")
    .select("id")
    .eq("conversation_id", conversationId)
    .eq("owner_id", user.id)
    .eq("role", "assistant")
    .contains("metadata", { in_reply_to_message_id: userMessageId })
    .maybeSingle();

  if (priorReply) return jsonResponse({ error: "This message already has an assistant response." }, 409);

  const { data: recentMessages, error: historyError } = await admin
    .from("messages")
    .select("id, role, content, created_at")
    .eq("conversation_id", conversationId)
    .eq("owner_id", user.id)
    .in("role", ["user", "assistant"])
    .order("created_at", { ascending: false })
    .limit(MAX_CONTEXT_MESSAGES);

  if (historyError) return jsonResponse({ error: "Conversation context could not be loaded." }, 500);

  const recentHistory = (recentMessages as MessageRow[] ?? [])
    .reverse()
    .filter((message) => message.role === "user" || message.role === "assistant")
    .map((message) => ({
      role: message.role,
      content: textFromContent(message.content),
    }))
    .filter((message) => message.content.length > 0);

  // Bound the total prompt size, retaining the newest context first.
  let remainingContextChars = MAX_TOTAL_CONTEXT_CHARS;
  const history = recentHistory
    .slice()
    .reverse()
    .flatMap((message) => {
      if (remainingContextChars <= 0) return [];
      const content = message.content.slice(-remainingContextChars);
      remainingContextChars -= content.length;
      return content ? [{ role: message.role, content }] : [];
    })
    .reverse();

  const systemPrompt = [
    "You are Dramora, the creative-development and production-planning assistant inside Dramora.",
    "The current studio is " + (project.studio === "film" ? "Film Studio" : "AI Video Studio") + ".",
    "The project is titled: " + project.title + ".",
    "Help the user develop ideas, stories, screenplays, scenes, shots, prompts, and production documents as appropriate to the studio.",
    "Do not claim to generate images or videos. Dramora prepares text and prompts for external tools.",
    "Preserve user-approved creative decisions. Do not claim that an artifact was saved unless the application confirms it.",
    "Be direct, useful, and specific. Ask a concise clarification only when a missing detail materially changes the result.",
    "Do not reveal private reasoning or hidden chain-of-thought. Provide concise conclusions and useful explanations.",
  ].join("\n");

  const providerResponse = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/v1/chat/completions`,
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL_ID,
        messages: [{ role: "system", content: systemPrompt }, ...history],
        max_tokens: MAX_OUTPUT_TOKENS,
        temperature: 0.7,
        stream: true,
        options: { rejectIfBusy: true },
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    },
  );

  if (!providerResponse.ok || !providerResponse.body) {
    // Do not expose provider response bodies, account identifiers or credentials.
    const status = providerResponse.status;
    return jsonResponse({ error: safeErrorMessage(status) }, status === 429 ? 429 : 502);
  }

  const reader = providerResponse.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let assistantText = "";
  let cancelled = false;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const persist = async (status: "complete" | "failed" | "interrupted") => {
        if (!assistantText.trim()) return;
        const { error } = await admin.from("messages").insert({
          owner_id: user.id,
          conversation_id: conversationId,
          role: "assistant",
          content: [{ type: "text", text: assistantText }],
          status,
          metadata: {
            provider: "cloudflare_workers_ai",
            model: MODEL_ID,
            in_reply_to_message_id: userMessageId,
          },
        });
        if (error) throw error;
      };

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          controller.enqueue(value);
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) assistantText += parseSseDelta(line);
        }

        buffer += decoder.decode();
        if (buffer) assistantText += parseSseDelta(buffer);
        if (cancelled) {
          await persist("interrupted");
          return;
        }
        if (!assistantText.trim()) {
          throw new Error("The provider returned no assistant text.");
        }
        await persist("complete");
        controller.close();
      } catch {
        try {
          await persist(cancelled ? "interrupted" : "failed");
        } catch {
          // The stream cannot safely expose database internals or provider data.
        }
        try {
          controller.enqueue(new TextEncoder().encode(
            'data: {"error":"The response was interrupted before it could be safely completed."}\n\n',
          ));
          controller.close();
        } catch {
          // The client may already have disconnected.
        }
      } finally {
        reader.releaseLock();
      }
    },
    async cancel() {
      cancelled = true;
      try { await reader.cancel(); } catch { /* already closed */ }
    },
  });

  return new Response(stream, {
    headers: {
      ...corsHeaders,
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
});
