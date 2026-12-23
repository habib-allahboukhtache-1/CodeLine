-- Defence-in-depth hardening for SECURITY DEFINER helpers and two RLS gaps.

-- 1) Pin search_path on the remaining SECURITY DEFINER functions.
--    (claim_submission/requeue and handle_new_user were fixed in the two
--    earlier migrations.)

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN'
  );
$$;

CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Allow service_role (or postgres superuser) to manage roles
  IF current_setting('request.jwt.claim.role', true) = 'service_role'
     OR session_user = 'postgres' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.role := 'USER';
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Only administrators or service_role may modify user roles';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.check_submission_rate_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  recent_count INT;
  active_count INT;
BEGIN
  IF current_setting('request.jwt.claim.role', true) = 'service_role' THEN
    RETURN NEW;
  END IF;

  SELECT COUNT(*) INTO recent_count
  FROM public.submissions
  WHERE user_id = NEW.user_id
    AND created_at > NOW() - INTERVAL '3 seconds';

  IF recent_count > 0 THEN
    RAISE EXCEPTION 'Rate limit exceeded: please wait 3 seconds between submissions';
  END IF;

  SELECT COUNT(*) INTO active_count
  FROM public.submissions
  WHERE user_id = NEW.user_id
    AND status IN ('QUEUED', 'RUNNING');

  IF active_count >= 10 THEN
    RAISE EXCEPTION 'Rate limit exceeded: too many pending submissions in queue';
  END IF;

  RETURN NEW;
END;
$$;

-- 2) profiles: an UPDATE policy with USING but no WITH CHECK lets the row be
--    rewritten into someone else's id (and arbitrary username content).
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 3) submissions: cap the source size (TEXT was unbounded) while keeping the
--    existing QUEUED-only insert rules.
DROP POLICY IF EXISTS "Users can insert own submissions" ON public.submissions;
CREATE POLICY "Users can insert own submissions"
  ON public.submissions
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'QUEUED'
    AND runtime_ms IS NULL
    AND memory_kb IS NULL
    AND length(source_code) <= 100000
  );
