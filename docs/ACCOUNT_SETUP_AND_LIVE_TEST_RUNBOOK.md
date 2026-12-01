# Dramora — setup and live-test runbook

This guide separates repository work from account-owner actions. Never commit API keys, paste them into chat, or place server-side keys in Vite `VITE_*` variables.

## Current verified state (1 December 2026)

- Supabase project `hiyevsafaiehlzuqcngf` is `ACTIVE_HEALTHY`.
- Migration `dramora_rag_and_usage_accounting` has now been applied to the live database.
- Verified live objects: `public.dramora_knowledge_chunks`, private provider budget/reservation/event tables, and the reserve/finalize/hybrid-search RPC signatures.
- Cloudflare provider budget is seeded enabled with a 10,000-Neuron daily ceiling and 1,000-Neuron reserve. Gemini and Groq budget rows remain disabled.
- The branch config now sets `[auth.email].enable_confirmations = true`. This changes local/project configuration; it does not by itself change the hosted Auth dashboard or supply SMTP.
- The live `dramora-chat` Edge Function has NOT been updated/deployed with provider routing, context/RAG, or usage reservations. Do not enable AI yet.
- Cloudflare keep-alive Worker source is committed but NOT deployed.

## Account-owner setup

### A. Cloudflare Workers AI (primary provider)

1. Open the [Cloudflare dashboard](https://dash.cloudflare.com/) and select the account that owns Dramora's Workers AI usage.
2. Find the Account ID on the account overview page.
3. Open **My Profile → API Tokens → Create Token**. Create a custom token with the minimum account-level permission required to run Workers AI (Workers AI: Run). Restrict it to the Dramora account.
4. Copy the token once and store it in a password manager.
5. In **Workers & Pages → Settings → Variables and Secrets** for the eventual Dramora Edge Function integration, add:
   - `CLOUDFLARE_ACCOUNT_ID`
   - `CLOUDFLARE_API_TOKEN`
   - `DRAMORA_CLOUDFLARE_FREE_TIER_CONFIRMED=true` only after checking the account plan, free allocation and billing state.
6. Do not turn on `DRAMORA_AI_ENABLED` until provider routing and budget accounting have passed tests.

### B. Google Gemini (optional creative fallback + embeddings)

1. Open [Google AI Studio API keys](https://aistudio.google.com/app/apikey).
2. Select/create the Google Cloud project intended for Dramora and create an API key.
3. Check the exact model's current free-tier RPM, TPM, daily quota and data-use terms in AI Studio before enabling it. Model availability and quotas can vary by project/region and change over time.
4. Important: Google's free-tier data-use terms may permit submitted content to be used to improve Google products. Dramora must obtain separate, explicit consent for **generation** and **embeddings** before sending private project material.
5. Store the key only as a Supabase Edge Function secret named `GEMINI_API_KEY`. Never put it in frontend environment variables.
6. Keep Gemini budget disabled until the account quota and data-handling consent flow are verified.

### C. Groq (background summaries/extraction)

1. Open [Groq Console](https://console.groq.com/keys).
2. Create a key for the Dramora project.
3. Check the actual organisation's current free-tier limits in Groq Console. Do not rely on published examples alone.
4. Store it only as the Supabase Edge Function secret `GROQ_API_KEY`.
5. Keep the Groq budget disabled until the background worker and usage accounting are tested.

### D. Supabase Edge Function secrets

1. Open [Supabase Dashboard](https://supabase.com/dashboard/project/hiyevsafaiehlzuqcngf).
2. Go to **Edge Functions → Secrets**.
3. Add provider secrets only after the corresponding adapters are merged and the final secret names are confirmed.
4. The Supabase runtime already provides its own URL and service-role environment values. Do not manually copy service-role keys into the frontend or Cloudflare keep-alive Worker.
5. The service-role key must remain server-side and must never be exposed in browser code.

### E. Email verification and SMTP

1. Open [Dramora Auth settings](https://supabase.com/dashboard/project/hiyevsafaiehlzuqcngf/auth/providers).
2. Under **Email provider**, ensure email signups are enabled and **Confirm email** is enabled.
3. Open **Project Settings → Authentication → SMTP Settings** (menu labels may vary).
4. Configure a production SMTP provider, sender name and verified sender address. Supabase's built-in email service has restrictive sending limits and is not suitable for reliable production onboarding.
5. Under **Authentication → URL Configuration**, set Dramora's real production Site URL and exact allowed redirect URLs for email confirmation.
6. Test a brand-new email address: sign up, receive email, click confirmation, then sign in. Also test expired and resent confirmation links.
7. Do not disable confirmation just to bypass SMTP delivery problems.

### F. Cloudflare Supabase activity monitor

Worker source: `infra/supabase-keepalive/`.

1. Open [Cloudflare Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages).
2. Create a Worker named `dramora-supabase-keepalive`.
3. Deploy the contents of `infra/supabase-keepalive` with Wrangler from the repository root:
   ```bash
   npx wrangler deploy --config infra/supabase-keepalive/wrangler.toml
   ```
4. Add Worker secrets:
   ```bash
   npx wrangler secret put SUPABASE_URL --config infra/supabase-keepalive/wrangler.toml
   npx wrangler secret put SUPABASE_ANON_KEY --config infra/supabase-keepalive/wrangler.toml
   ```
   Use `https://hiyevsafaiehlzuqcngf.supabase.co` for the URL and the project's publishable key (or legacy anon key) for the key.
5. Check **Settings → Triggers → Cron Triggers** and confirm `0 6 * * *` (daily 06:00 UTC / 07:00 WAT).
6. Use **Workers → Logs** and **Trigger → Cron** / test tooling to confirm a 200 response. Do not add a service-role key.
7. This read-only activity check is not a backup and is not a contractual guarantee against Supabase pausing. Keep separate database and Storage backups.

## Tests required before AI is enabled

- Provider authentication failures never reveal keys or provider response bodies.
- Gemini is never called without current consent for the exact purpose (generation vs embeddings).
- User A cannot retrieve User B's chunks, summaries, conversations or project data.
- Every retrieval query is scoped by both owner_id and project_id inside SQL.
- Indexing is idempotent by source ID + source version + chunk index; updates remove or supersede stale chunks.
- Empty/weak retrieval returns no context rather than unrelated project data.
- Reservations are atomic under concurrent requests; finalized usage is recorded once; failed-before-provider-call reservations are released; ambiguous provider outcomes are charged conservatively.
- Daily budget rollover uses UTC; provider RPM and per-user RPM limits are tested.
- No paid fallback, billing upgrade, or hidden credit use occurs on quota exhaustion.
- Verify Cloudflare Neurons against Cloudflare's dashboard; do not infer Neurons from token counts.
- Confirm user-facing usage screens show actual vs estimated units accurately.
- Email verification and recovery flows work with the configured SMTP sender.

## Important: what is not ready yet

The database foundation is live, but `dramora-chat` still uses the old Cloudflare-only flow, fixed 16-message context, and does not call the new reservation or RAG RPCs. Provider adapters, chunk ingestion/embedding worker, background Groq jobs, consent UI and end-to-end tests still need code implementation. Keep `DRAMORA_AI_ENABLED` off. PR #11 must remain unmerged until those changes and CI pass.
