CREATE EXTENSION IF NOT EXISTS pg_net;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  perform net.http_post(
    -- In production, this URL should be set via environment variables or Supabase Vault.
    -- For this prototype, we'll hardcode the URL based on the NEXT_PUBLIC_SUPABASE_URL and edge function name
    -- as a placeholder, though it's better to configure it properly per environment.
    url := 'https://imjeetbsqeztjtbxnhuj.supabase.co/functions/v1/send-welcome-email',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
    ),
    body := jsonb_build_object('type', 'INSERT', 'table', 'profiles', 'record', row_to_json(NEW))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_profiles_created
  AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
