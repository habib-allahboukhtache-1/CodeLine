-- Harden the welcome-email webhook without changing default behaviour:
--   1) Pin search_path on the SECURITY DEFINER function.
--   2) Allow the edge-function URL to be overridden per environment instead of
--      the hardcoded project URL (forks/self-hosted deployments were posting
--      to the wrong Supabase project).
--   3) Skip the HTTP call entirely when the service role key setting is
--      missing instead of sending an empty "Bearer " header.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  edge_url TEXT;
  service_key TEXT;
BEGIN
  service_key := current_setting('app.settings.service_role_key', true);
  edge_url := coalesce(
    current_setting('app.settings.edge_function_url', true),
    'https://imjeetbsqeztjtbxnhuj.supabase.co/functions/v1/send-welcome-email'
  );

  IF service_key IS NULL OR service_key = '' THEN
    RAISE WARNING 'handle_new_user: app.settings.service_role_key is not configured; skipping welcome email';
    RETURN NEW;
  END IF;

  perform net.http_post(
    url := edge_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || service_key
    ),
    body := jsonb_build_object('type', 'INSERT', 'table', 'profiles', 'record', row_to_json(NEW))
  );

  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.handle_new_user() IS
  'Sends the welcome email via the send-welcome-email edge function. Configure app.settings.service_role_key (and optionally app.settings.edge_function_url) in database settings.';
