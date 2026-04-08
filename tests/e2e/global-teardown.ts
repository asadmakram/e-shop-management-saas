import { readFile } from 'fs/promises';
import path from 'path';
import type { FullConfig } from '@playwright/test';

export default async function globalTeardown(config: FullConfig) {
  const root = path.resolve(__dirname, '../../');
  const data = JSON.parse(await readFile(path.resolve(root, 'tests/e2e/global-setup.json'), 'utf8'));
  if (data?.pid) {
    try {
      process.kill(data.pid, 'SIGTERM');
    } catch (error) {
      // ignore if process is already closed
    }
  }
}
