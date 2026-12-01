import { createClient } from "npm:@supabase/supabase-js@2";

const MODEL_ID = "@cf/google/gemma-4-26b-a4b-it";
const MAX_CONTEXT_MESSAGES = 16;
const MAX_TOTAL_CONTEXT_CHARS = 32_000;
const MAX_USER_MESSAGE_CHARS = 8_000;
const MAX_REQUEST_BYTES = 4_096;
const MAX_OUTPUT_TOKENS = 1_200;
const REQUEST_TIMEOUT_MS = 45_000;

type MessageRow = {
  id: string;
  role: string;
  content: unknown;
  created_at: string;
};

function validConfiguredOrigin(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    const isLocalHttp = url.protocol === "http:" &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1");
    if (url.origin !== value || (url.protocol !== "https:" && !isLocalHttp)) return null;
    return value;
  } catch {
    return null;
  }
}

function corsHeaders(origin: string | null, allowedOrigin: string | null): HeadersInit {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Cache-Control": "no-store",
    "Vary": "Origin",
  };
  if (origin && allowedOrigin && origin === allowedOrigin) {
    headers["Access-Control-Allow-Origin"] = allowedOrigin;
  }
  return headers;
}

function jsonResponse(
  body: unknown,
  status = 200,
  headers: HeadersInit = {},
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "Content-Type": "application/json" },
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

function parseSseEvent(line: string): { delta: string; failed: boolean } {
  if (!line.startsWith("data:")) return { delta: "", failed: false };
  const payload = line.slice(5).trim();
  if (!payload || payload === "[DONE]") return { delta: "", failed: false };
  try {
    const event = JSON.parse(payload);
    const failed = Boolean(event?.error) ||
      event?.choices?.[0]?.finish_reason === "error";
    const delta = event?.choices?.[0]?.delta?.content;
    return { delta: typeof delta === "string" ? delta : "", failed };
  } catch {
    return { delta: "", failed: false };
  }
}

function safeErrorMessage(status: number): string {
  if (status === 429) {
    return "Dramora's current free AI request allowance is exhausted. AI actions are paused; saved work remains available.";
  }
  if (status === 503 || status === 529) {
    return "The approved AI model is temporarily at capacity. Try again later.";
  }
  return "The approved AI provider could not complete this request.";
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

Deno.serve(async (request) => {
  const requestOrigin = request.headers.get("Origin");
  const configuredOrigin = validConfiguredOrigin(Deno.env.get("DRAMORA_APP_ORIGIN"));
  const headers = corsHeaders(requestOrigin, configuredOrigin);

  // Exact-origin CORS is a browser boundary, not a replacement for JWT auth.
  // Requests without the configured app Origin are rejected.
  if (!configuredOrigin || !requestOrigin || requestOrigin !== configuredOrigin) {
    return jsonResponse({ error: "This application origin is not allowed." }, 403, headers);
  }

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers });
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405, headers);
  }

  const contentLength = Number(request.headers.get("Content-Length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    return jsonResponse({ error: "The request is too large." }, 413, headers);
  }

  const authorization = request.headers.get("Authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return jsonResponse({ error: "Authentication is required." }, 401, headers);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse({ error: "Dramora's server-side database configuration is incomplete." }, 503, headers);
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  const user = authData.user;
  if (authError || !user) {
    return jsonResponse({ error: "Your session is invalid or expired." }, 401, headers);
  }

  let body: { conversationId?: unknown; userMessageId?: unknown };
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_REQUEST_BYTES) {
      return jsonResponse({ error: "The request is too large." }, 413, headers);
    }
    body = JSON.parse(rawBody);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return jsonResponse({ error: "The request body must be a JSON object." }, 400, headers);
    }
  } catch {
    return jsonResponse({ error: "The request body must be valid JSON." }, 400, headers);
  }

  const conversationId = typeof body.conversationId === "string" ? body.conversationId : "";
  const userMessageId = typeof body.userMessageId === "string" ? body.userMessageId : "";
  if (!isUuid(conversationId) || !isUuid(userMessageId)) {
    return jsonResponse({ error: "Valid conversationId and userMessageId values are required." }, 400, headers);
  }

  // The flags are deliberate fail-closed latches. The free-tier flag must be
  // set only after the account owner checks Cloudflare plan and billing state.
  if (Deno.env.get("DRAMORA_AI_ENABLED") !== "true" ||
      Deno.env.get("DRAMORA_CLOUDFLARE_FREE_TIER_CONFIRMED") !== "true") {
    return jsonResponse({
      error: "AI is disabled until the Cloudflare Workers Free account and billing status are verified.",
    }, 503, headers);
  }

  const accountId = Deno.env.get("CLOUDFLARE_ACCOUNT_ID");
  const apiToken = Deno.env.get("CLOUDFLARE_API_TOKEN");
  if (!accountId || !apiToken) {
    return jsonResponse({ error: "The approved AI provider credentials are not configured." }, 503, headers);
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
    return jsonResponse({ error: "Conversation not found or access denied." }, 404, headers);
  }

  const { data: project, error: projectError } = await admin
    .from("projects")
    .select("id, title, studio")
    .eq("id", conversation.project_id)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (projectError || !project) {
    return jsonResponse({ error: "Project not found or access denied." }, 404, headers);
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
    return jsonResponse({ error: "The source user message was not found." }, 404, headers);
  }

  const sourceText = textFromContent(sourceMessage.content).trim();
  if (!sourceText) {
    return jsonResponse({ error: "The source message does not contain text." }, 400, headers);
  }
  if (sourceText.length > MAX_USER_MESSAGE_CHARS) {
    return jsonResponse({ error: "Messages are limited to 8,000 characters for AI requests." }, 413, headers);
  }

  const { data: priorReply, error: priorReplyError } = await admin
    .from("messages")
    .select("id")
    .eq("conversation_id", conversationId)
    .eq("owner_id", user.id)
    .eq("role", "assistant")
    .contains("metadata", { in_reply_to_message_id: userMessageId })
    .maybeSingle();

  if (priorReplyError) {
    return jsonResponse({ error: "The request status could not be verified. Try again later." }, 500, headers);
  }
  if (priorReply) {
    return jsonResponse({ error: "This message already has an assistant response." }, 409, headers);
  }

  // The database function enforces 5 requests/minute and 20/user/day, plus
  // a 100-request/day global ceiling. It fails closed if quota storage fails.
  const { data: quotaAllowed, error: quotaError } = await admin.rpc(
    "consume_dramora_ai_quota",
    { p_user_id: user.id },
  );
  if (quotaError) {
    return jsonResponse({ error: "AI usage protection is temporarily unavailable. Try again later." }, 503, headers);
  }
  if (quotaAllowed !== true) {
    return jsonResponse({
      error: "Dramora's current free AI request allowance is exhausted. AI actions are paused; saved work remains available.",
    }, 429, headers);
  }

  const { data: recentMessages, error: historyError } = await admin
    .from("messages")
    .select("id, role, content, created_at")
    .eq("conversation_id", conversationId)
    .eq("owner_id", user.id)
    .in("role", ["user", "assistant"])
    .order("created_at", { ascending: false })
    .limit(MAX_CONTEXT_MESSAGES);

  if (historyError) {
    return jsonResponse({ error: "Conversation context could not be loaded." }, 500, headers);
  }

  const recentHistory = (recentMessages as MessageRow[] ?? [])
    .reverse()
    .map((message) => ({
      role: message.role,
      content: textFromContent(message.content),
    }))
    .filter((message) => message.content.length > 0);

  let remainingContextChars = MAX_TOTAL_CONTEXT_CHARS;
  const history = recentHistory.slice().reverse().flatMap((message) => {
    if (remainingContextChars <= 0) return [];
    const content = message.content.slice(-remainingContextChars);
    remainingContextChars -= content.length;
    return content ? [{ role: message.role, content }] : [];
  }).reverse();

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

  let providerResponse: Response;
  try {
    providerResponse = await fetch(
      "https://api.cloudflare.com/client/v4/accounts/" +
        encodeURIComponent(accountId) + "/ai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + apiToken,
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
  } catch {
    return jsonResponse({ error: "The approved AI provider timed out or could not be reached. No paid fallback was attempted." }, 504, headers);
  }

  if (!providerResponse.ok || !providerResponse.body) {
    const status = providerResponse.status;
    return jsonResponse({ error: safeErrorMessage(status) }, status === 429 ? 429 : 502, headers);
  }

  const reader = providerResponse.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let assistantText = "";
  let cancelled = false;
  let providerStreamFailed = false;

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
          for (const line of lines) {
            const event = parseSseEvent(line);
            if (event.failed) providerStreamFailed = true;
            assistantText += event.delta;
          }
        }

        buffer += decoder.decode();
        if (buffer) {
          const event = parseSseEvent(buffer);
          if (event.failed) providerStreamFailed = true;
          assistantText += event.delta;
        }
        if (cancelled) {
          await persist("interrupted");
          return;
        }
        if (providerStreamFailed) throw new Error("The provider stream reported an error.");
        if (!assistantText.trim()) throw new Error("The provider returned no assistant text.");
        await persist("complete");
        controller.close();
      } catch {
        try {
          await persist(cancelled ? "interrupted" : "failed");
        } catch {
          // Do not expose database internals or provider data.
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
      ...headers,
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
});
