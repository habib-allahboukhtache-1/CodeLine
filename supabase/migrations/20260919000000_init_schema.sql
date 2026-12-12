-- Role Enum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');
CREATE TYPE "Difficulty" AS ENUM ('EASY', 'MEDIUM', 'HARD');
CREATE TYPE "SubmissionStatus" AS ENUM ('QUEUED', 'RUNNING', 'ACCEPTED', 'WRONG_ANSWER', 'TIME_LIMIT_EXCEEDED', 'MEMORY_LIMIT_EXCEEDED', 'COMPILE_ERROR', 'RUNTIME_ERROR', 'INTERNAL_ERROR');

-- Profiles Table (references auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  role "Role" DEFAULT 'USER'
);

-- Problems Table
CREATE TABLE problems (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  input_format TEXT NOT NULL,
  output_format TEXT NOT NULL,
  constraints TEXT NOT NULL,
  difficulty "Difficulty" NOT NULL,
  tags TEXT[] NOT NULL,
  time_limit_ms INT NOT NULL,
  memory_limit_mb INT NOT NULL,
  supported_languages TEXT[] NOT NULL
);

-- TestCases Table
CREATE TABLE test_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  input TEXT NOT NULL,
  expected_output TEXT NOT NULL,
  is_sample BOOLEAN DEFAULT false
);

-- Submissions Table
CREATE TABLE submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  language TEXT NOT NULL,
  source_code TEXT NOT NULL,
  status "SubmissionStatus" DEFAULT 'QUEUED',
  runtime_ms INT,
  memory_kb INT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- SubmissionResults Table
CREATE TABLE submission_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  test_case_id UUID NOT NULL REFERENCES test_cases(id) ON DELETE CASCADE,
  status "SubmissionStatus" NOT NULL,
  runtime_ms INT,
  memory_kb INT,
  output TEXT
);

-- Contests Table
CREATE TABLE contests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  duration_minutes INT NOT NULL
);

-- ContestProblems Table
CREATE TABLE contest_problems (
  contest_id UUID NOT NULL REFERENCES contests(id) ON DELETE CASCADE,
  problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  PRIMARY KEY (contest_id, problem_id)
);

-- ContestParticipants Table
CREATE TABLE contest_participants (
  contest_id UUID NOT NULL REFERENCES contests(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  score INT DEFAULT 0,
  penalty INT DEFAULT 0,
  PRIMARY KEY (contest_id, user_id)
);

-- Row Level Security (RLS)

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE submission_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE contests ENABLE ROW LEVEL SECURITY;
ALTER TABLE contest_problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE contest_participants ENABLE ROW LEVEL SECURITY;

-- 1. Profiles: readable by everyone, writable by the user themselves
CREATE POLICY "Profiles are viewable by everyone" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Helper function to check if current user is admin
CREATE OR REPLACE FUNCTION is_admin() RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN'
  );
$$ LANGUAGE sql SECURITY DEFINER;

-- 2. Problems, Contests, Contest_Problems: readable by everyone, writable by ADMIN
CREATE POLICY "Problems viewable by everyone" ON problems FOR SELECT USING (true);
CREATE POLICY "Problems writable by admin" ON problems FOR ALL USING (is_admin());

CREATE POLICY "Contests viewable by everyone" ON contests FOR SELECT USING (true);
CREATE POLICY "Contests writable by admin" ON contests FOR ALL USING (is_admin());

CREATE POLICY "Contest problems viewable by everyone" ON contest_problems FOR SELECT USING (true);
CREATE POLICY "Contest problems writable by admin" ON contest_problems FOR ALL USING (is_admin());

-- 3. Test Cases: is_sample=true readable by everyone, is_sample=false hidden from anon/authenticated. Writable by ADMIN.
CREATE POLICY "Sample test cases viewable by everyone" ON test_cases FOR SELECT USING (is_sample = true);
-- Allow service_role to read all test cases (bypassing RLS by using service_role key ignores policies anyway, but explicit is fine)
-- Writable by admin
CREATE POLICY "Test cases writable by admin" ON test_cases FOR ALL USING (is_admin());

-- 4. Submissions & Results: readable by owning user or admin or service_role. 
CREATE POLICY "Submissions viewable by owner or admin" ON submissions FOR SELECT USING (auth.uid() = user_id OR is_admin());
CREATE POLICY "Users can insert own submissions" ON submissions FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Submission results viewable by owner or admin" ON submission_results FOR SELECT USING (
  EXISTS (SELECT 1 FROM submissions WHERE submissions.id = submission_results.submission_id AND (submissions.user_id = auth.uid() OR is_admin()))
);

-- Note: service_role key automatically bypasses RLS in Supabase, so we do not need explicit policies for the worker.
-- Users cannot update submissions or results because there is no UPDATE policy for them!

-- 5. Contest Participants: readable by everyone, insert by user
CREATE POLICY "Contest participants viewable by everyone" ON contest_participants FOR SELECT USING (true);
CREATE POLICY "Users can register themselves" ON contest_participants FOR INSERT WITH CHECK (auth.uid() = user_id);


-- RPC Function: claim_submission()
-- Claims exactly one QUEUED submission, atomically sets it to RUNNING, and returns it.
CREATE OR REPLACE FUNCTION claim_submission()
RETURNS SETOF submissions AS $$
BEGIN
  RETURN QUERY
  UPDATE submissions
  SET status = 'RUNNING'
  WHERE id = (
    SELECT id
    FROM submissions
    WHERE status = 'QUEUED'
    ORDER BY created_at ASC
    LIMIT 1
    FOR UPDATE SKIP LOCKED
  )
  RETURNING *;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
