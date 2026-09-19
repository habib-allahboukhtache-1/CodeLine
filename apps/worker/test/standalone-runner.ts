import { FIXTURES } from './fixtures';
import { createSandboxVolume, compileCode, deleteSandboxVolume } from '../src/compile';
import { executeCode } from '../src/execute';
import { getVerdict } from '../src/verdict';
import { randomUUID } from 'crypto';

async function runFixture(name: string, fixture: any) {
    const id = randomUUID().slice(0, 8);
    const timeLimitMs = 2000;
    const memoryLimitMb = 64; // Small limit to trigger MLE fast

    console.log(`Running fixture: ${name}...`);
    
    let volumeName = '';
    try {
        volumeName = await createSandboxVolume(id, fixture.language, fixture.code);
        
        const compileRes = await compileCode(volumeName, fixture.language);
        
        let execRes = null;
        if (compileRes.success) {
            execRes = await executeCode(volumeName, fixture.language, "2 3\n", timeLimitMs, memoryLimitMb);
        }

        const { verdict, message } = getVerdict(
            compileRes.success,
            compileRes.stderr,
            execRes,
            fixture.expected,
            timeLimitMs
        );

        console.log(`[${name}] Verdict: ${verdict}`);
        if (message) {
            console.log(`[${name}] Message: ${message.split('\\n')[0]}`); // Print first line of message
        }
    } catch (err) {
        console.error(`[${name}] Error:`, err);
    } finally {
        if (volumeName) {
            await deleteSandboxVolume(volumeName);
        }
    }
}

async function main() {
    for (const [name, fixture] of Object.entries(FIXTURES)) {
        await runFixture(name, fixture);
        console.log('---');
    }
}

main().catch(console.error);
