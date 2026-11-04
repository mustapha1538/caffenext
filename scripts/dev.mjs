import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const backend = join(root, 'backend');
const frontend = join(root, 'frontend');
console.log('Building the backend before starting CAFFENEXT…');
try { execFileSync(process.execPath, [join(backend, 'node_modules/typescript/bin/tsc'), '-p', join(backend, 'tsconfig.json')], { cwd: backend, stdio: 'inherit' }); }
catch { console.error('Backend build failed. Check the messages above.'); process.exit(1); }
const processes = [
  spawn(process.execPath, ['--env-file=.env', 'dist/server.js'], { cwd: backend, stdio: 'inherit', windowsHide: true }),
  spawn(process.execPath, [join(frontend, 'node_modules/vite/bin/vite.js'), '--host', 'localhost'], { cwd: frontend, stdio: 'inherit', windowsHide: true }),
];
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of processes) if (child.exitCode === null) child.kill();
}
for (const child of processes) {
  child.once('error', () => { console.error('A development process could not start. Check dependencies and ports 4000/5173.'); stop(1); });
  child.once('exit', code => { if (!stopping) stop(code ?? 1); });
}
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
console.log('Storefront: http://localhost:5173 — keep this terminal open. Press Ctrl+C to stop.');
