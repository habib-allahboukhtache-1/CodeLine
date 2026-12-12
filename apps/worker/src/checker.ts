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
    await exec(`docker create --name ${containerName} --network none --memory 256m --memory-swap 256m --pids-limit 64 python:3.10-alpine python /sandbox/checker.py /sandbox/input.txt /sandbox/expected.txt /sandbox/output.txt`);

    // 3. Copy the files into the container
    await exec(`docker cp "${tmpDir}/." ${containerName}:/sandbox/`);

    // 4. Start the container and capture output
    return await new Promise((resolve) => {
      let stdout = '';
      let stderr = '';

      const proc = spawn('docker', ['start', '-a', containerName]);

      proc.stdout.on('data', (data) => stdout += data.toString());
      proc.stderr.on('data', (data) => stderr += data.toString());

      const timeoutHandle = setTimeout(() => {
        exec(`docker kill ${containerName}`).catch(() => {});
        resolve({ success: false, message: 'Custom checker timed out' });
      }, 5000);

      proc.on('close', (code) => {
        clearTimeout(timeoutHandle);
        const output = stdout.trim();
        if (output === '1') {
          resolve({ success: true });
        } else {
          resolve({ success: false, message: stderr || 'Wrong Answer (Custom Checker)' });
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
