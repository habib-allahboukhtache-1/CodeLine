import { Worker } from 'bullmq';
import Redis from 'ioredis';
import { prisma } from './db';
import { createSandboxVolume, compileCode, deleteSandboxVolume } from './compile';
import { executeCode } from './execute';
import { getVerdict } from './verdict';
import { randomUUID } from 'crypto';
import { CONFIG } from './config';

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

const connection = new Redis(REDIS_URL, {
  maxRetriesPerRequest: null,
});

export const worker = new Worker('submissions', async job => {
  const { submissionId, problemId, language, sourceCode } = job.data;
  
  console.log(`Processing submission ${submissionId} for problem ${problemId}`);

  // Mark submission as RUNNING
  await prisma.submission.update({
    where: { id: submissionId },
    data: { status: 'RUNNING' }
  });

  // Fetch test cases for the problem
  const testCases = await prisma.testCase.findMany({
    where: { problem_id: problemId }
  });

  if (!testCases.length) {
    throw new Error(`No test cases found for problem ${problemId}`);
  }

  // Fetch problem constraints
  const problem = await prisma.problem.findUnique({
    where: { id: problemId }
  });

  if (!problem) {
    throw new Error(`Problem ${problemId} not found`);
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
      
      // Save compile error result for the first test case as an example
      await prisma.submissionResult.create({
        data: {
          submission_id: submissionId,
          test_case_id: testCases[0].id,
          status: 'COMPILE_ERROR',
          output: compileRes.stderr
        }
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

        if (execRes && execRes.usage) {
          maxRuntime = Math.max(maxRuntime, execRes.usage.timeMs);
          maxMemory = Math.max(maxMemory, execRes.usage.memoryKb);
        }

        // Map short verdict to enum
        let fullStatus = 'ACCEPTED';
        if (verdict === 'WA') fullStatus = 'WRONG_ANSWER';
        else if (verdict === 'TLE') fullStatus = 'TIME_LIMIT_EXCEEDED';
        else if (verdict === 'MLE') fullStatus = 'MEMORY_LIMIT_EXCEEDED';
        else if (verdict === 'RE') fullStatus = 'RUNTIME_ERROR';
        
        await prisma.submissionResult.create({
          data: {
            submission_id: submissionId,
            test_case_id: testCase.id,
            status: fullStatus as any,
            runtime_ms: execRes?.usage?.timeMs || 0,
            memory_kb: execRes?.usage?.memoryKb || 0,
            output: message || execRes?.stdout || ''
          }
        });

        if (verdict !== 'AC') {
          finalStatus = fullStatus;
          break; // Stop running on first failure
        }
      }
    }
  } catch (err) {
    console.error(`Error processing submission ${submissionId}:`, err);
    finalStatus = 'INTERNAL_ERROR';
  } finally {
    if (volumeName) {
      await deleteSandboxVolume(volumeName);
    }
  }

  // Update final submission status
  await prisma.submission.update({
    where: { id: submissionId },
    data: {
      status: finalStatus as any,
      runtime_ms: maxRuntime,
      memory_kb: maxMemory,
    }
  });

  console.log(`Finished submission ${submissionId} with status ${finalStatus}`);
}, { connection });

worker.on('failed', (job, err) => {
  if (job) {
    console.error(`Job ${job.id} failed:`, err);
  }
});
