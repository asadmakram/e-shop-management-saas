import { spawn } from 'child_process';
import { writeFile } from 'fs/promises';
import path from 'path';
import waitOn from 'wait-on';
import type { FullConfig } from '@playwright/test';

export default async function globalSetup(config: FullConfig) {
  const root = path.resolve(__dirname, '../../');
  const serverProcess = spawn('npm', ['run', 'dev:server'], {
    cwd: root,
    shell: true,
    stdio: 'inherit',
  });

  await waitOn({
    resources: ['http://localhost:4000'],
    timeout: 60000,
    interval: 500,
  });

  await writeFile(path.resolve(root, 'tests/e2e/global-setup.json'), JSON.stringify({ pid: serverProcess.pid }), 'utf8');
}
