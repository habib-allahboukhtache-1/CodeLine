import { spawn } from 'child_process';
import { LANGUAGES } from './config';
import { randomUUID } from 'crypto';

const MAX_OUTPUT_BYTES = 64 * 1024; // 64 KB cap per stream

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
    let outputExceeded = false;
    let killed = false;

    const killContainer = () => {
      if (killed) return;
      killed = true;
      spawn('docker', ['kill', containerName]);
    };

    const proc = spawn('docker', [
      'run',
      '--rm',
      '-i',
      `--name=${containerName}`,
      '--network=none',
      '--cpus=1',
      `--memory=${memoryLimitMb}m`,
      `--memory-swap=${memoryLimitMb}m`,
      '--pids-limit=64',
      '--cap-drop=ALL',
      '--security-opt=no-new-privileges',
      '--read-only',
      '--tmpfs=/tmp:rw,noexec,nosuid,size=16m',
      '-v', `${volumeName}:/sandbox:ro`,
      langConfig.image,
      ...langConfig.runCmd,
    ]);

    proc.stdout.on('data', (data: Buffer) => {
      if (outputExceeded) return;
      const chunk = data.toString();
      if (Buffer.byteLength(stdout) + Buffer.byteLength(chunk) > MAX_OUTPUT_BYTES) {
        outputExceeded = true;
        stdout += chunk.slice(0, Math.max(0, MAX_OUTPUT_BYTES - stdout.length));
        killContainer();
      } else {
        stdout += chunk;
      }
    });

    proc.stderr.on('data', (data: Buffer) => {
      if (outputExceeded) return;
      const chunk = data.toString();
      if (Buffer.byteLength(stderr) + Buffer.byteLength(chunk) > MAX_OUTPUT_BYTES) {
        outputExceeded = true;
        stderr += chunk.slice(0, Math.max(0, MAX_OUTPUT_BYTES - stderr.length));
        killContainer();
      } else {
        stderr += chunk;
      }
    });

    let timeoutHandle: NodeJS.Timeout;

    proc.on('close', (code) => {
      clearTimeout(timeoutHandle);
      const endTime = Date.now();
      const sanitize = (str: string) => str.replace(/\/sandbox\//g, '');

      // Ensure container is cleaned up
      spawn('docker', ['rm', '-f', containerName]);

      if (outputExceeded) {
        resolve({
          stdout: sanitize(stdout),
          stderr: 'Output limit exceeded (64 KB)',
          exitCode: 1,
          timeTakenMs: endTime - startTime,
          timedOut: false,
        });
        return;
      }

      resolve({
        stdout: sanitize(stdout),
        stderr: sanitize(stderr),
        exitCode: code,
        timeTakenMs: endTime - startTime,
        timedOut,
      });
    });

    if (input) {
      proc.stdin.write(input);
    }
    proc.stdin.end();

    // Wall-clock timeout enforcement (buffer of 100ms)
    timeoutHandle = setTimeout(() => {
      timedOut = true;
      killContainer();
    }, timeLimitMs + 100);
  });
}
