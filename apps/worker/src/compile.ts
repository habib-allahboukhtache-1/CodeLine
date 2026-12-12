import { spawn } from 'child_process';
import { promisify } from 'util';
import { LANGUAGES } from './config';
import { logger } from './logger';

const exec = promisify(require('child_process').exec);

export async function createSandboxVolume(submissionId: string, language: string, sourceCode: string): Promise<string> {
    const volumeName = `codearena-sub-${submissionId}`;
    
    // Create the docker volume
    await exec(`docker volume create ${volumeName}`);
    
    const langConfig = LANGUAGES[language];
    if (!langConfig) {
        throw new Error(`Unsupported language: ${language}`);
    }

    // Write the source code into the volume using a tiny alpine container
    return new Promise((resolve, reject) => {
        const proc = spawn('docker', [
            'run', '--rm', '-i',
            '-v', `${volumeName}:/sandbox`,
            'alpine',
            'sh', '-c', `cat > /sandbox/${langConfig.sourceFileName} && chmod -R 777 /sandbox`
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

export async function compileCode(volumeName: string, language: string): Promise<{ success: boolean, stdout: string, stderr: string }> {
    const langConfig = LANGUAGES[language];
    if (!langConfig || !langConfig.compileCmd) {
        // No compilation needed (e.g. Python, JS)
        return { success: true, stdout: '', stderr: '' };
    }

    return new Promise((resolve) => {
        let stdout = '';
        let stderr = '';

        // Compile with strict limits but allow write access to the volume
        const proc = spawn('docker', [
            'run', '--rm',
            '--network', 'none',
            '--memory', '512m',
            '--memory-swap', '512m',
            '--pids-limit=64',
            '-v', `${volumeName}:/sandbox`,
            langConfig.image,
            ...(langConfig.compileCmd || [])
        ]);

        proc.stdout.on('data', (data) => stdout += data.toString());
        proc.stderr.on('data', (data) => stderr += data.toString());

        proc.on('close', (code) => {
            const sanitize = (str: string) => str.replace(/\/sandbox\//g, '');
            resolve({
                success: code === 0,
                stdout: sanitize(stdout),
                stderr: sanitize(stderr)
            });
        });
        
        // Timeout compilation after 10 seconds
        setTimeout(() => {
            try {
                spawn('docker', ['kill', proc.pid?.toString() || '']);
            } catch (e) {}
            resolve({ success: false, stdout, stderr: stderr + '\\nCompilation timed out.' });
        }, 10000);
    });
}
