// Row shapes for the Supabase tables the web app reads directly.

export type Role = 'USER' | 'ADMIN';
export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

export interface Profile {
  id: string;
  username: string;
  role: Role;
  created_at?: string;
}

export interface Problem {
  id: string;
  title: string;
  description: string;
  input_format: string;
  output_format: string;
  constraints: string;
  difficulty: Difficulty;
  tags: string[];
  time_limit_ms: number;
  memory_limit_mb: number;
  supported_languages: string[];
}

export interface TestCase {
  id: string;
  problem_id: string;
  input: string;
  expected_output: string;
  is_sample: boolean;
}

export interface Submission {
  id: string;
  user_id: string;
  problem_id: string;
  language: string;
  source_code: string;
  status: string;
  runtime_ms: number | null;
  memory_kb: number | null;
  created_at: string;
  problems?: Pick<Problem, 'id' | 'title'>;
}

export interface SubmissionResult {
  id: string;
  submission_id: string;
  test_case_id: string;
  status: string;
  runtime_ms: number | null;
  memory_kb: number | null;
  output: string | null;
  test_cases?: TestCase;
}

export interface Contest {
  id: string;
  title: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
}

export interface ContestProblem {
  contest_id: string;
  problem_id: string;
  label: string;
  problems?: Problem;
}

export interface ContestParticipant {
  contest_id: string;
  user_id: string;
  score: number;
  penalty: number;
  profiles?: Pick<Profile, 'username'>;
}
