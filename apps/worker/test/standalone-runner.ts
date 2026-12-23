import { FIXTURES, Fixture } from './fixtures';
import { createSandboxVolume, compileCode, deleteSandboxVolume } from '../src/compile';
import { executeCode } from '../src/execute';
import { getVerdict, Verdict } from '../src/verdict';
import { randomUUID } from 'crypto';

const TIME_LIMIT_MS = 2000;
const MEMORY_LIMIT_MB = 64;

interface FixtureOutcome {
    name: string;
    expected: Verdict[];
    actual: Verdict | 'ERROR';
    pass: boolean;
}

async function runFixture(name: string, fixture: Fixture): Promise<FixtureOutcome> {
    const expected = Array.isArray(fixture.expectedVerdict)
        ? fixture.expectedVerdict
        : [fixture.expectedVerdict];

    const id = randomUUID().slice(0, 8);
    let volumeName = '';
    let actual: Verdict | 'ERROR' = 'ERROR';

    try {
        volumeName = await createSandboxVolume(id, fixture.language, fixture.code);

        const compileRes = await compileCode(volumeName, fixture.language);

        let execRes = null;
        if (compileRes.success) {
            execRes = await executeCode(volumeName, fixture.language, "2 3\n", TIME_LIMIT_MS, MEMORY_LIMIT_MB);
        }

        const { verdict } = getVerdict(
            compileRes.success,
            compileRes.stderr,
            execRes,
            fixture.expected,
            TIME_LIMIT_MS
        );
        actual = verdict;
    } catch (err) {
        console.error(`[${name}] runner error:`, err);
    } finally {
        if (volumeName) {
            await deleteSandboxVolume(volumeName);
        }
    }

    const pass = expected.includes(actual as Verdict);
    const icon = pass ? 'PASS' : 'FAIL';
    console.log(`[${icon}] ${name}: expected ${expected.join('|')}, got ${actual}`);
    return { name, expected, actual, pass };
}

async function main() {
    const outcomes: FixtureOutcome[] = [];

    for (const [name, fixture] of Object.entries(FIXTURES)) {
        outcomes.push(await runFixture(name, fixture));
    }

    const failed = outcomes.filter((o) => !o.pass);
    console.log('---');
    console.log(`${outcomes.length - failed.length}/${outcomes.length} fixtures passed`);

    if (failed.length > 0) {
        console.error(`Failed: ${failed.map((f) => `${f.name} (got ${f.actual})`).join(', ')}`);
        process.exitCode = 1;
    }
}

main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
});
