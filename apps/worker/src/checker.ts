import { spawn } from 'child_process';
import { promisify } from 'util';
import { randomUUID } from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

const exec = promisify(require('child_process').exec);

export async function runCustomChecker(
  checkerCode: string,
  input: string,
  expectedOutput: string,
  userOutput: string
): Promise<{ success: boolean, message?: string }> {
  const runId = randomUUID().slice(0, 8);
  const containerName = `codearena-checker-${runId}`;
  const tmpDir = path.join(os.tmpdir(), containerName);
  
  try {
    // 1. Write the files to the host tmp folder
    await fs.mkdir(tmpDir, { recursive: true });
    await fs.writeFile(path.join(tmpDir, 'input.txt'), input);
    await fs.writeFile(path.join(tmpDir, 'expected.txt'), expectedOutput);
    await fs.writeFile(path.join(tmpDir, 'output.txt'), userOutput);
    await fs.writeFile(path.join(tmpDir, 'checker.py'), checkerCode);

    // 2. Create the container (do not start it yet)
    //    Same isolation posture as the judge sandbox: no capabilities, no
    //    privilege escalation, read-only root with a small writable /tmp,
    //    non-root user.
    await exec(
      `docker create --name ${containerName} ` +
      `--network none --memory 256m --memory-swap 256m --pids-limit 64 ` +
      `--cap-drop ALL --security-opt no-new-privileges --read-only ` +
      `--tmpfs /tmp:rw,noexec,nosuid,size=16m --user 65534:65534 ` +
      `python:3.10-alpine python /sandbox/checker.py /sandbox/input.txt /sandbox/expected.txt /sandbox/output.txt`
    );

    // 3. Copy the files into the container
    await exec(`docker cp "${tmpDir}/." ${containerName}:/sandbox/`);

    // 4. Start the container and capture output
    return await new Promise((resolve) => {
      let stdout = '';
      let stderr = '';
      let settled = false;
      const MAX_CHECKER_OUTPUT = 8 * 1024;

      const proc = spawn('docker', ['start', '-a', containerName]);

      proc.stdout.on('data', (data) => {
        if (stdout.length < MAX_CHECKER_OUTPUT) stdout += data.toString().slice(0, MAX_CHECKER_OUTPUT - stdout.length);
      });
      proc.stderr.on('data', (data) => {
        if (stderr.length < MAX_CHECKER_OUTPUT) stderr += data.toString().slice(0, MAX_CHECKER_OUTPUT - stderr.length);
      });

      const timeoutHandle = setTimeout(() => {
        if (settled) return;
        settled = true;
        exec(`docker kill ${containerName}`).catch(() => {});
        resolve({ success: false, message: 'Custom checker timed out' });
      }, 5000);

      proc.on('close', (code) => {
        clearTimeout(timeoutHandle);
        if (settled) return;
        settled = true;
        const output = stdout.trim();
        if (code === 0 && output === '1') {
          resolve({ success: true });
        } else {
          resolve({ success: false, message: stderr || `Wrong Answer (Custom Checker, exit ${code})` });
        }
      });
    });
  } catch (err: any) {
    return { success: false, message: err.message };
  } finally {
    // Clean up tmp folder and container
    try {
      await fs.rm(tmpDir, { recursive: true, force: true });
    } catch (e) {}
    try {
      await exec(`docker rm -f ${containerName}`);
    } catch (e) {}
  }
}
