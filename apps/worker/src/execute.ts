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
  /** Best-effort peak memory in KB; 0 when the run was too short to sample. */
  maxMemoryKb: number;
}

const MEMORY_SAMPLE_INTERVAL_MS = 500;

/** Parse docker stats "12.34MiB / 256MiB" into KB. Returns 0 on anything unexpected. */
export function parseMemUsageToKb(raw: string): number {
  const used = raw.split('/')[0].trim();
  const match = used.match(/^([\d.]+)\s*([KMGT]i?B)$/i);
  if (!match) return 0;
  const value = parseFloat(match[1]);
  const unit = match[2].toUpperCase();
  const multiplier = unit.startsWith('T') ? 1024 * 1024 * 1024
    : unit.startsWith('G') ? 1024 * 1024
    : unit.startsWith('M') ? 1024
    : unit.startsWith('K') ? 1
    : 1 / 1024; // bytes
  return Math.round(value * multiplier);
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
    let timedOut = false;
    let outputExceeded = false;
    let killed = false;
    let maxMemoryKb = 0;
    let samplingMemory = false;

    const killContainer = () => {
      if (killed) return;
      killed = true;
      spawn('docker', ['kill', containerName]);
    };

    // Best-effort peak memory sampling. docker stats is the only portable way
    // to observe a container's memory from outside; short runs may never be
    // sampled, in which case maxMemoryKb stays 0 (honest "not measured").
    const sampleMemory = () => {
      if (killed || samplingMemory) return;
      samplingMemory = true;
      const stats = spawn('docker', ['stats', '--no-stream', '--format', '{{.MemUsage}}', containerName]);
      let out = '';
      stats.stdout.on('data', (data: Buffer) => { out += data.toString(); });
      stats.on('close', () => {
        samplingMemory = false;
        const kb = parseMemUsageToKb(out.trim());
        if (kb > maxMemoryKb) maxMemoryKb = kb;
      });
      stats.on('error', () => { samplingMemory = false; });
    };
    const memoryTimer = setInterval(sampleMemory, MEMORY_SAMPLE_INTERVAL_MS);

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

    // Byte-accurate output caps: accumulate Buffers and count real bytes so a
    // stream of multi-byte characters cannot exceed the 64 KB limit.
    const stdoutChunks: Buffer[] = [];
    const stderrChunks: Buffer[] = [];
    let stdoutBytes = 0;
    let stderrBytes = 0;

    const collect = (isStdout: boolean) => (data: Buffer) => {
      if (outputExceeded) return;
      const used = isStdout ? stdoutBytes : stderrBytes;
      const remaining = MAX_OUTPUT_BYTES - used;
      if (data.length > remaining) {
        const slice = data.subarray(0, Math.max(0, remaining));
        if (isStdout) { stdoutChunks.push(slice); stdoutBytes += slice.length; }
        else { stderrChunks.push(slice); stderrBytes += slice.length; }
        outputExceeded = true;
        killContainer();
        return;
      }
      if (isStdout) { stdoutChunks.push(data); stdoutBytes += data.length; }
      else { stderrChunks.push(data); stderrBytes += data.length; }
    };

    proc.stdout.on('data', collect(true));
    proc.stderr.on('data', collect(false));

    let timeoutHandle: NodeJS.Timeout;

    proc.on('close', (code) => {
      clearTimeout(timeoutHandle);
      clearInterval(memoryTimer);
      const endTime = Date.now();
      const sanitize = (str: string) => str.replace(/\/sandbox\//g, '');
      const stdout = Buffer.concat(stdoutChunks).toString();
      const stderr = Buffer.concat(stderrChunks).toString();

      // Ensure container is cleaned up
      spawn('docker', ['rm', '-f', containerName]);

      if (outputExceeded) {
        resolve({
          stdout: sanitize(stdout),
          stderr: 'Output limit exceeded (64 KB)',
          exitCode: 1,
          timeTakenMs: endTime - startTime,
          timedOut: false,
          maxMemoryKb,
        });
        return;
      }

      resolve({
        stdout: sanitize(stdout),
        stderr: sanitize(stderr),
        exitCode: code,
        timeTakenMs: endTime - startTime,
        timedOut,
        maxMemoryKb,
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
