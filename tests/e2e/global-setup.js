const { spawn } = require('child_process');
const { writeFile } = require('fs').promises;
const path = require('path');
const waitOn = require('wait-on');

module.exports = async () => {
  const root = path.resolve(__dirname, '../../');
  const serverProcess = spawn('npm', ['run', 'dev:server'], {
    cwd: root,
    shell: true,
    stdio: 'inherit',
  });

  await waitOn({
    resources: ['tcp:127.0.0.1:4000'],
    timeout: 60000,
    interval: 500,
  });

  await writeFile(path.resolve(root, 'tests/e2e/global-setup.json'), JSON.stringify({ pid: serverProcess.pid }));
};
