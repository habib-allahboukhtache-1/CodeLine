import { spawn } from 'child_process';
import { promisify } from 'util';
import { randomUUID } from 'crypto';
import { LANGUAGES } from './config';
import { logger } from './logger';

const exec = promisify(require('child_process').exec);
const MAX_COMPILE_OUTPUT_BYTES = 64 * 1024;

export async function createSandboxVolume(submissionId: string, language: string, sourceCode: string): Promise<string> {
  const volumeName = `codearena-sub-${submissionId}`;

  await exec(`docker volume create ${volumeName}`);

  const langConfig = LANGUAGES[language];
  if (!langConfig) {
    throw new Error(`Unsupported language: ${language}`);
  }

  return new Promise((resolve, reject) => {
    const proc = spawn('docker', [
      'run', '--rm', '-i',
      '--network=none',
      '--cap-drop=ALL',
      '--security-opt=no-new-privileges',
      '-v', `${volumeName}:/sandbox`,
      'alpine',
      'sh', '-c', `cat > /sandbox/${langConfig.sourceFileName} && chmod -R 777 /sandbox`,
    ]);

    proc.on('close', (code) => {
      if (code === 0) resolve(volumeName);
      else reject(new Error(`Failed to write source code to volume, exit code: ${code}`));
    });

    proc.stdin.write(sourceCode);
    proc.stdin.end();
  });
}

export async function deleteSandboxVolume(volumeName: string): Promise<void> {
  try {
    await exec(`docker volume rm ${volumeName}`);
  } catch (err) {
    logger.error('Failed to delete volume', { volumeName, error: String(err) });
  }
}

export async function compileCode(volumeName: string, language: string): Promise<{ success: boolean; stdout: string; stderr: string }> {
  const langConfig = LANGUAGES[language];
  if (!langConfig || !langConfig.compileCmd) {
    return { success: true, stdout: '', stderr: '' };
  }

  const compileContainerName = `codearena-compile-${randomUUID().slice(0, 8)}`;

  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let settled = false;

    const proc = spawn('docker', [
      'run', '--rm',
      `--name=${compileContainerName}`,
      '--network=none',
      '--cpus=1',
      '--memory=512m',
      '--memory-swap=512m',
      '--pids-limit=64',
      '--cap-drop=ALL',
      '--security-opt=no-new-privileges',
      '--tmpfs=/tmp:rw,noexec,nosuid,size=64m',
      '-v', `${volumeName}:/sandbox`,
      langConfig.image,
      ...(langConfig.compileCmd || []),
    ]);

    proc.stdout.on('data', (data: Buffer) => {
      if (stdout.length < MAX_COMPILE_OUTPUT_BYTES) {
        stdout += data.toString().slice(0, MAX_COMPILE_OUTPUT_BYTES - stdout.length);
      }
    });

    proc.stderr.on('data', (data: Buffer) => {
      if (stderr.length < MAX_COMPILE_OUTPUT_BYTES) {
        stderr += data.toString().slice(0, MAX_COMPILE_OUTPUT_BYTES - stderr.length);
      }
    });

    const timeoutHandle = setTimeout(() => {
      if (settled) return;
      settled = true;
      spawn('docker', ['kill', compileContainerName]);
      spawn('docker', ['rm', '-f', compileContainerName]);
      resolve({
        success: false,
        stdout,
        stderr: stderr + '\nCompilation timed out.',
      });
    }, 10000);

    proc.on('close', (code) => {
      clearTimeout(timeoutHandle);
      if (settled) return;
      settled = true;
      const sanitize = (str: string) => str.replace(/\/sandbox\//g, '');
      resolve({
        success: code === 0,
        stdout: sanitize(stdout),
        stderr: sanitize(stderr),
      });
    });
  });
}
