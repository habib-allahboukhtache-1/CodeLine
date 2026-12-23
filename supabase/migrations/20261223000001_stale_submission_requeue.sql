-- Recover submissions stuck in RUNNING when a judge worker dies mid-run
-- (crashed process, or the GitHub Actions job hitting its 10-minute timeout).
-- There was no lease or heartbeat, so a stuck row blocked its submission forever.
--
--   * submissions.started_at records when a worker claimed the row
--   * claim_submission() sets it (and pins search_path)
--   * requeue_stale_submissions() puts abandoned RUNNING rows back in the queue

ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ;

CREATE OR REPLACE FUNCTION public.claim_submission()
RETURNS SETOF public.submissions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  RETURN QUERY
  UPDATE public.submissions
  SET status = 'RUNNING',
      started_at = NOW()
  WHERE id = (
    SELECT id
    FROM public.submissions
    WHERE status = 'QUEUED'
    ORDER BY created_at ASC
    LIMIT 1
    FOR UPDATE SKIP LOCKED
  )
  RETURNING *;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.claim_submission() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_submission() TO service_role;

CREATE OR REPLACE FUNCTION public.requeue_stale_submissions(stale_after INTERVAL DEFAULT INTERVAL '15 minutes')
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  requeued INT;
BEGIN
  UPDATE public.submissions
  SET status = 'QUEUED',
      started_at = NULL
  WHERE status = 'RUNNING'
    AND coalesce(started_at, created_at) < NOW() - stale_after;
  GET DIAGNOSTICS requeued = ROW_COUNT;
  RETURN requeued;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.requeue_stale_submissions(INTERVAL) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.requeue_stale_submissions(INTERVAL) TO service_role;
