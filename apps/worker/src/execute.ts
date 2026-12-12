import { spawn } from 'child_process';
import { LANGUAGES } from './config';
import { randomUUID } from 'crypto';

export interface ExecutionResult {
    stdout: string;
    stderr: string;
    exitCode: number | null;
    timeTakenMs: number;
    timedOut: boolean;
}

export async function executeCode(
    volumeName: string,
    language: string,
    input: string,
    timeLimitMs: number,
    memoryLimitMb: number = 256
): Promise<ExecutionResult> {
    const langConfig = LANGUAGES[language];
    if (!langConfig) throw new Error(`Unsupported language: ${language}`);

    const containerName = `codearena-exec-${randomUUID().slice(0, 8)}`;
    
    return new Promise((resolve) => {
        const startTime = Date.now();
        let stdout = '';
        let stderr = '';
        let timedOut = false;

        const proc = spawn('docker', [
            'run',
            '--rm',
            '-i', // Keep STDIN open
            `--name=${containerName}`,
            '--network=none',
            `--memory=${memoryLimitMb}m`,
            `--memory-swap=${memoryLimitMb}m`,
            '--pids-limit=64',
            '--cap-drop=ALL',
            '--security-opt=no-new-privileges',
            '--read-only',
            '--tmpfs=/tmp',
            '-v', `${volumeName}:/sandbox:ro`, // Read-only mount
            langConfig.image,
            ...langConfig.runCmd
        ]);

        proc.stdout.on('data', (data) => stdout += data.toString());
        proc.stderr.on('data', (data) => stderr += data.toString());

        let timeoutHandle: NodeJS.Timeout;

        proc.on('close', (code) => {
            clearTimeout(timeoutHandle);
            const endTime = Date.now();
            
            // Sanitize internal container paths from output
            const sanitize = (str: string) => str.replace(/\/sandbox\//g, '');
            
            resolve({
                stdout: sanitize(stdout),
                stderr: sanitize(stderr),
                exitCode: code,
                timeTakenMs: endTime - startTime,
                timedOut
            });
        });

        // Write input to stdin
        if (input) {
            proc.stdin.write(input);
        }
        proc.stdin.end();

        // Wall-clock timeout enforcement (buffer of 100ms)
        timeoutHandle = setTimeout(() => {
            timedOut = true;
            // Forcefully kill the container from outside
            spawn('docker', ['kill', containerName]);
        }, timeLimitMs + 100);
    });
}
