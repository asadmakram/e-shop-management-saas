const { readFile } = require('fs').promises;
const path = require('path');

module.exports = async () => {
  const root = path.resolve(__dirname, '../../');
  const data = JSON.parse(await readFile(path.resolve(root, 'tests/e2e/global-setup.json'), 'utf8'));
  if (data?.pid) {
    try {
      process.kill(data.pid, 'SIGTERM');
    } catch (error) {
      // ignore if already terminated
    }
  }
};
