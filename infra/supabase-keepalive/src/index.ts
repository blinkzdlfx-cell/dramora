export interface Env {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
}

interface ScheduledController {
  scheduledTime: number;
  cron: string;
}

export default {
  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(checkSupabase(env));
  },
};

async function checkSupabase(env: Env): Promise<void> {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    throw new Error("Supabase keep-alive secrets are not configured.");
  }

  const base = env.SUPABASE_URL.replace(/\/$/, "");
  const url = new URL("/rest/v1/projects", base);
  url.searchParams.set("select", "id");
  url.searchParams.set("limit", "1");

  const startedAt = Date.now();
  const response = await fetch(url, {
    method: "GET",
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Accept: "application/json",
      "Cache-Control": "no-store",
    },
    signal: AbortSignal.timeout(15_000),
  });

  const elapsedMs = Date.now() - startedAt;
  console.log(JSON.stringify({
    event: "supabase_keepalive",
    status: response.status,
    elapsedMs,
    checkedAt: new Date().toISOString(),
  }));

  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    throw new Error(`Supabase activity check failed (${response.status}): ${detail}`);
  }
}
