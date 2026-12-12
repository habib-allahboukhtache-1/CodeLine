-- Fix 1: claim_submission() is SECURITY DEFINER and currently callable by
-- anon/authenticated by default (Postgres grants EXECUTE on new public
-- functions to PUBLIC unless revoked). Since it bypasses RLS and returns
-- RETURNING *, including source_code, any logged-in user could otherwise
-- call it directly via supabase.rpc('claim_submission') and read someone
-- else's queued submission. Restrict it to the worker's service role only.
REVOKE EXECUTE ON FUNCTION claim_submission() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION claim_submission() TO service_role;

-- Fix 2: tables are not part of the supabase_realtime publication by
-- default, so postgres_changes subscriptions silently receive nothing until
-- a table is explicitly added. Without this, the frontend's Realtime
-- subscription on a submission's row never fires.
ALTER PUBLICATION supabase_realtime ADD TABLE public.submissions;

-- Included proactively for the live contest standings page — not needed
-- yet, but cheap to add now instead of a third migration later.
ALTER PUBLICATION supabase_realtime ADD TABLE public.contest_participants;