import { spawn } from 'child_process';
import { createServer as createViteServer } from 'vite';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

async function main() {
  const vite = await createViteServer({
    root,
    server: { port: 5173, strictPort: true },
    configFile: path.join(root, 'vite.config.js'),
  });

  await vite.listen();
  console.log('\n  Vite dev server running on http://localhost:5173\n');

  // Spawn node directly with Electron's CLI entry point — more reliable
  // than going through the .cmd wrapper on Windows (avoids EINVAL on Node 22+).
  const electronCli = path.join(root, 'node_modules', 'electron', 'cli.js');
  const electron = spawn(process.execPath, [electronCli, '.'], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: 'development' },
  });

  electron.on('close', (code) => {
    vite.close();
    process.exit(code || 0);
  });

  process.on('SIGINT', () => {
    electron.kill();
    vite.close();
    process.exit(0);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
