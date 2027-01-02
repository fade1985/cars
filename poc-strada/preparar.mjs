// Baja Strada (MIT, 90 MB) a poc-strada/strada, siempre la misma versión. No se guarda en nuestro repositorio.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const VERSION = '49c6e860c5370dbeac152e8b1a59f57cb88c219a', dir = fileURLToPath(new URL('strada/', import.meta.url)), correr = (c, ...a) => execFileSync(c, a, { cwd: dir, stdio: 'inherit', shell: c === 'npm' });
if (existsSync(dir + 'node_modules/three')) console.log('Strada ya está en poc-strada/strada');
else {
  mkdirSync(dir, { recursive: true });
  if (!existsSync(dir + '.git')) correr('git', 'init', '-q');
  correr('git', 'fetch', '-q', '--depth', '1', 'https://github.com/Leonxlnx/Strada', VERSION); correr('git', 'checkout', '-q', '--detach', 'FETCH_HEAD');
  correr('npm', 'ci', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund');
}
