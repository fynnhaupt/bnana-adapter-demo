import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
// The resource lives in <server>/resources/<name>.
const serverDir = resolve(root, '..', '..');

// Must match `admin_api_bind` in server.cfg.
const serverUrl = process.env.AMERICASM_ADMIN_URL ?? 'http://127.0.0.1:30123';

// Prefer the CLI next to the server, otherwise take it from PATH.
const cliName = process.platform === 'win32' ? 'americasm-cli.exe' : 'americasm-cli';
const localCli = join(serverDir, cliName);
const cli = existsSync(localCli) ? localCli : cliName;

const args = ['dev', root, '--server', serverUrl];
// The CLI reads AMERICASM_ADMIN_TOKEN itself when no token file is given.
if ((process.env.AMERICASM_ADMIN_TOKEN ?? '') === '') {
  args.push('--token-file', join(serverDir, 'admin_token.txt'));
}
args.push(...process.argv.slice(2));

const child = spawn(cli, args, { stdio: 'inherit' });

child.on('error', (error) => {
  console.error(`Could not start ${cli}: ${error.message}`);
  process.exitCode = 1;
});
child.on('exit', (code) => {
  process.exitCode = code ?? 1;
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => child.kill(signal));
}
