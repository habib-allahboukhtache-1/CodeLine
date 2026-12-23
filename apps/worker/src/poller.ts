import { createClient } from '@supabase/supabase-js';
import { createSandboxVolume, compileCode, deleteSandboxVolume } from './compile';
import { executeCode } from './execute';
import { getVerdict } from './verdict';
import { runCustomChecker } from './checker';
import { logger } from './logger';
import { randomUUID } from 'crypto';

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseUrl || !supabaseServiceKey) {
  logger.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

export async function startPoller(options: { once?: boolean } = {}) {
  const { once = false } = options;
  logger.info('Judge Worker started and polling Supabase for queued submissions...', { once });

  // Recover submissions abandoned by an earlier worker (crash or Actions timeout)
  const { data: requeued, error: requeueError } = await supabase.rpc('requeue_stale_submissions');
  if (requeueError) {
    logger.warn('Could not requeue stale submissions', { error: requeueError.message });
  } else if (requeued) {
    logger.info('Requeued stale RUNNING submissions', { count: requeued });
  }

  while (true) {
    try {
      // 1. Claim a queued submission via RPC
      const { data: submissions, error: claimError } = await supabase.rpc('claim_submission');

      if (claimError) {
        logger.error('Error claiming submission', { error: claimError.message });
        if (once) return;
        await sleep(2000);
        continue;
      }

      if (!submissions || submissions.length === 0) {
        if (once) {
          logger.info('No queued submissions remaining; exiting drain mode');
          return;
        }
        // No queued submissions, wait before polling again
        await sleep(1000);
        continue;
      }

      const submission = submissions[0];
      const { id: submissionId, user_id: userId, problem_id: problemId, language, source_code: sourceCode, created_at: createdAt } = submission;
      
      logger.info('Processing submission', { submissionId, problemId });

      // 2. Fetch test cases (using service role, so RLS is bypassed for hidden test cases)
      const { data: testCases, error: tcError } = await supabase
        .from('test_cases')
        .select('*')
        .eq('problem_id', problemId);

      if (tcError || !testCases || testCases.length === 0) {
        logger.error('Error fetching test cases', { problemId, error: tcError?.message });
        await updateSubmissionStatus(submissionId, 'INTERNAL_ERROR', 0, 0);
        continue;
      }

      // 3. Fetch problem constraints
      const { data: problem, error: probError } = await supabase
        .from('problems')
        .select('*')
        .eq('id', problemId)
        .single();

      if (probError || !problem) {
        logger.error('Error fetching problem', { problemId, error: probError?.message });
        await updateSubmissionStatus(submissionId, 'INTERNAL_ERROR', 0, 0);
        continue;
      }

      const timeLimitMs = problem.time_limit_ms || 2000;
      const memoryLimitMb = problem.memory_limit_mb || 256;

      let volumeName = '';
      let finalStatus = 'ACCEPTED';
      let maxRuntime = 0;
      let maxMemory = 0;

      try {
        const id = randomUUID().slice(0, 8);
        volumeName = await createSandboxVolume(id, language as any, sourceCode);
        
        const compileRes = await compileCode(volumeName, language as any);

        if (!compileRes.success) {
          finalStatus = 'COMPILE_ERROR';
          
          await supabase.from('submission_results').insert({
            submission_id: submissionId,
            test_case_id: testCases[0].id,
            status: 'COMPILE_ERROR',
            output: compileRes.stderr
          });
        } else {
          for (const testCase of testCases) {
            const execRes = await executeCode(volumeName, language as any, testCase.input, timeLimitMs, memoryLimitMb);
            
            const { verdict, message } = getVerdict(
              compileRes.success,
              compileRes.stderr,
              execRes,
              testCase.expected_output,
              timeLimitMs
            );

            if (execRes) {
              maxRuntime = Math.max(maxRuntime, execRes.timeTakenMs);
              maxMemory = Math.max(maxMemory, execRes.maxMemoryKb);
            }

            let finalVerdict = verdict;
            let finalMessage = message;

            // If it's technically an exact match or WA, check if we have a custom checker
            // Wait, if it's already CE, TLE, MLE, RE, we keep the original verdict
            if (problem.checker_code && (verdict === 'AC' || verdict === 'WA')) {
              const checkerRes = await runCustomChecker(
                problem.checker_code,
                testCase.input,
                testCase.expected_output,
                execRes!.stdout
              );
              if (checkerRes.success) {
                finalVerdict = 'AC';
                finalMessage = undefined;
              } else {
                finalVerdict = 'WA';
                finalMessage = checkerRes.message;
              }
            }

            let fullStatus = 'ACCEPTED';
            if (finalVerdict === 'WA') fullStatus = 'WRONG_ANSWER';
            else if (finalVerdict === 'TLE') fullStatus = 'TIME_LIMIT_EXCEEDED';
            else if (finalVerdict === 'MLE') fullStatus = 'MEMORY_LIMIT_EXCEEDED';
            else if (finalVerdict === 'RE') fullStatus = 'RUNTIME_ERROR';
            
            await supabase.from('submission_results').insert({
              submission_id: submissionId,
              test_case_id: testCase.id,
              status: fullStatus,
              runtime_ms: execRes?.timeTakenMs || 0,
              memory_kb: execRes?.maxMemoryKb || 0,
              output: finalMessage || execRes?.stdout || ''
            });

            if (finalVerdict !== 'AC') {
              finalStatus = fullStatus;
              break;
            }
          }
        }
      } catch (err) {
        logger.error('Error processing submission', { submissionId, error: String(err) });
        finalStatus = 'INTERNAL_ERROR';
      } finally {
        if (volumeName) {
          await deleteSandboxVolume(volumeName);
        }
      }

      // 4. Update final submission status
      await updateSubmissionStatus(submissionId, finalStatus, maxRuntime, maxMemory);
      await updateContestStandings(userId, problemId, createdAt);
      logger.info('Finished submission', { submissionId, finalStatus });

    } catch (error) {
      logger.error('Unhandled error in poller loop', { error: String(error) });
      await sleep(2000);
    }
  }
}

async function updateContestStandings(userId: string, problemId: string, submittedAt: string) {
  const { data: contestLinks } = await supabase
    .from('contest_problems')
    .select('contest_id, contests(id, start_time, end_time)')
    .eq('problem_id', problemId);

  if (!contestLinks || contestLinks.length === 0) return;

  const subTime = new Date(submittedAt).getTime();

  for (const link of contestLinks) {
    const contest = (link as any).contests;
    if (!contest) continue;
    const startMs = new Date(contest.start_time).getTime();
    const endMs = new Date(contest.end_time).getTime();
    if (subTime < startMs || subTime > endMs) continue;

    const { data: cProbs } = await supabase
      .from('contest_problems')
      .select('problem_id')
      .eq('contest_id', contest.id);

    const probIds = (cProbs || []).map((p: any) => p.problem_id);
    if (probIds.length === 0) continue;

    const { data: subs } = await supabase
      .from('submissions')
      .select('problem_id, status, created_at')
      .eq('user_id', userId)
      .in('problem_id', probIds)
      .gte('created_at', contest.start_time)
      .lte('created_at', contest.end_time)
      .order('created_at', { ascending: true });

    if (!subs) continue;

    let score = 0;
    let penalty = 0;
    const solved = new Set<string>();
    const wrongCounts = new Map<string, number>();

    for (const s of subs) {
      if (solved.has(s.problem_id)) continue;
      if (s.status === 'ACCEPTED') {
        solved.add(s.problem_id);
        score += 100;
        const minsFromStart = Math.max(0, Math.floor((new Date(s.created_at).getTime() - startMs) / 60000));
        penalty += minsFromStart + (wrongCounts.get(s.problem_id) || 0) * 20;
      } else if (s.status !== 'QUEUED' && s.status !== 'RUNNING') {
        wrongCounts.set(s.problem_id, (wrongCounts.get(s.problem_id) || 0) + 1);
      }
    }

    await supabase.from('contest_participants').upsert(
      { contest_id: contest.id, user_id: userId, score, penalty },
      { onConflict: 'contest_id,user_id' }
    );
  }
}

async function updateSubmissionStatus(id: string, status: string, runtime: number, memory: number) {
  await supabase.from('submissions').update({
    status: status,
    runtime_ms: runtime,
    memory_kb: memory,
  }).eq('id', id);
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
