-- Security Hardening Migration across all 8 tables
-- Covers: privilege escalation on profiles.role, status spoofing on submissions,
-- score spoofing on contest_participants, and submission rate limiting.

-- 1. Profiles: prevent non-service-role users from setting or escalating role
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles
  FOR INSERT
  WITH CHECK (auth.uid() = id AND role = 'USER');

CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_prevent_profile_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_role_escalation
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_role_escalation();

-- 2. Submissions: enforce QUEUED initial status + rate limiting
DROP POLICY IF EXISTS "Users can insert own submissions" ON public.submissions;
CREATE POLICY "Users can insert own submissions"
  ON public.submissions
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'QUEUED'
    AND runtime_ms IS NULL
    AND memory_kb IS NULL
  );

CREATE OR REPLACE FUNCTION public.check_submission_rate_limit()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_check_submission_rate_limit ON public.submissions;
CREATE TRIGGER trg_check_submission_rate_limit
  BEFORE INSERT ON public.submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.check_submission_rate_limit();

-- 3. Contest Participants: prevent score/penalty spoofing on registration
DROP POLICY IF EXISTS "Users can register themselves" ON public.contest_participants;
CREATE POLICY "Users can register themselves"
  ON public.contest_participants
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND COALESCE(score, 0) = 0
    AND COALESCE(penalty, 0) = 0
  );
