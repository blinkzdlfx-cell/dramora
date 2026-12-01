# Dramora Supabase activity monitor

This is a separate Cloudflare Worker. It sends one read-only Supabase Data API
request every day at 06:00 UTC (07:00 WAT). It uses the publishable/anon key
only; never put the service-role key in this Worker.

## Configure

1. Create a Cloudflare Worker named `dramora-supabase-keepalive`.
2. Deploy this directory with Wrangler.
3. Add Worker secrets:
   - `SUPABASE_URL`: `https://hiyevsafaiehlzuqcngf.supabase.co`
   - `SUPABASE_ANON_KEY`: the project's publishable key (or legacy anon key).
4. Confirm the Cron Trigger is `0 6 * * *` (daily at 06:00 UTC).
5. Check Worker Logs after the first scheduled execution. A successful run logs
   `supabase_keepalive` with HTTP status 200.

The request reads at most one project ID through the existing RLS-protected
`projects` table. It does not write user data or expose credentials to clients.

## Important limitation

Supabase Free inactivity pausing is based on project activity and its policy can
change. This daily request is an activity safeguard, not a contractual guarantee
against pausing. It is not a database backup. Keep independent exports/backups
for project documents and Storage objects.
