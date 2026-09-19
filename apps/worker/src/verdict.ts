import { ExecutionResult } from './execute';
import { compareOutput } from './compare';

export type Verdict = 'AC' | 'WA' | 'TLE' | 'MLE' | 'CE' | 'RE';

export function getVerdict(
    compileSuccess: boolean,
    compileStderr: string,
    execResult: ExecutionResult | null,
    expectedOutput: string,
    timeLimitMs: number
): { verdict: Verdict, message?: string } {
    if (!compileSuccess) {
        return { verdict: 'CE', message: compileStderr };
    }

    if (!execResult) throw new Error('Execution result is missing');

    if (execResult.timedOut || execResult.timeTakenMs > timeLimitMs) {
        return { verdict: 'TLE' };
    }

    // OOM killed container usually returns 137 or 139
    if (execResult.exitCode === 137) {
        return { verdict: 'MLE' };
    }

    if (execResult.exitCode !== 0) {
        return { verdict: 'RE', message: execResult.stderr };
    }

    if (compareOutput(execResult.stdout, expectedOutput)) {
        return { verdict: 'AC' };
    } else {
        return { verdict: 'WA' };
    }
}
