import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareOutput } from '../src/compare';
import { getVerdict } from '../src/verdict';
import type { ExecutionResult } from '../src/execute';

function exec(overrides: Partial<ExecutionResult> = {}): ExecutionResult {
    return {
        stdout: '',
        stderr: '',
        exitCode: 0,
        timeTakenMs: 10,
        timedOut: false,
        maxMemoryKb: 0,
        ...overrides,
    };
}

// compareOutput

test('compareOutput ignores trailing whitespace on each line', () => {
    assert.equal(compareOutput('5  \n', '5'), true);
    assert.equal(compareOutput('1  \n2\t', '1\n2'), true);
});

test('compareOutput treats CRLF and LF as equivalent', () => {
    assert.equal(compareOutput('1\r\n2', '1\n2'), true);
});

test('compareOutput keeps leading whitespace significant', () => {
    assert.equal(compareOutput(' 5', '5'), true); // whole output is trimmed
    assert.equal(compareOutput('1\n  2', '1\n2'), false); // inner indentation differs
});

test('compareOutput rejects different content or order', () => {
    assert.equal(compareOutput('6', '5'), false);
    assert.equal(compareOutput('1\n2', '2\n1'), false);
    assert.equal(compareOutput('', '5'), false);
});

// getVerdict

test('getVerdict returns CE when compilation failed', () => {
    const { verdict } = getVerdict(false, 'error: expected ;', null, '5', 1000);
    assert.equal(verdict, 'CE');
});

test('getVerdict returns TLE when the run timed out', () => {
    const { verdict } = getVerdict(true, '', exec({ timedOut: true, timeTakenMs: 1200 }), '5', 1000);
    assert.equal(verdict, 'TLE');
});

test('getVerdict returns TLE when wall-clock exceeds the limit', () => {
    const { verdict } = getVerdict(true, '', exec({ timeTakenMs: 1005 }), '5', 1000);
    assert.equal(verdict, 'TLE');
});

test('getVerdict returns MLE for an OOM-killed container (137)', () => {
    const { verdict } = getVerdict(true, '', exec({ exitCode: 137 }), '5', 1000);
    assert.equal(verdict, 'MLE');
});

test('getVerdict returns RE for a non-zero exit', () => {
    const { verdict } = getVerdict(true, '', exec({ exitCode: 1, stderr: 'boom' }), '5', 1000);
    assert.equal(verdict, 'RE');
});

test('getVerdict returns AC on matching output', () => {
    const { verdict } = getVerdict(true, '', exec({ stdout: '5\n' }), '5', 1000);
    assert.equal(verdict, 'AC');
});

test('getVerdict returns WA on mismatched output', () => {
    const { verdict } = getVerdict(true, '', exec({ stdout: '6\n' }), '5', 1000);
    assert.equal(verdict, 'WA');
});

test('getVerdict must not silently pass a failed compile as AC', () => {
    // Regression guard: CE must win over an accidental stdout match.
    const { verdict } = getVerdict(false, 'syntax error', exec({ stdout: '5' }), '5', 1000);
    assert.equal(verdict, 'CE');
});
