import { access, cp, mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Cross-platform standalone helper: when cloning AeroLens without a separate
// upstream/mechanica checkout, mirrors root node_modules/{three,ajv} into
// upstream/mechanica/node_modules so every ESM import resolves identically
// on Windows, macOS, and Linux (including GitHub Actions CI & Pages).
const root = fileURLToPath(new URL('../', import.meta.url));
const pin = JSON.parse(await readFile(join(root, 'upstream/mechanica.lock.json'), 'utf8'));
const exists = async p => { try { await access(p); return true; } catch { return false; } };

const targetModules = join(root, 'upstream/mechanica/node_modules');
const targetThree = join(targetModules, 'three');

if (await exists(join(targetThree, 'package.json'))) {
  const pkg = JSON.parse(await readFile(join(targetThree, 'package.json'), 'utf8'));
  console.log(`Already bootstrapped: Three.js ${pkg.version} at upstream/mechanica/node_modules/three`);
  process.exit(0);
}

const sourceThree = join(root, 'node_modules/three');
if (!(await exists(join(sourceThree, 'package.json')))) {
  throw new Error('Root node_modules/three not found. Run `npm install` at the repository root first.');
}
const pkg = JSON.parse(await readFile(join(sourceThree, 'package.json'), 'utf8'));
if (pkg.version !== pin.resolvedThreeVersion) {
  throw new Error(`Expected Three.js ${pin.resolvedThreeVersion}, found ${pkg.version}`);
}

await mkdir(targetModules, { recursive: true });
await cp(sourceThree, targetThree, { recursive: true });

const sourceAjv = join(root, 'node_modules/ajv');
if (await exists(join(sourceAjv, 'package.json'))) {
  await cp(sourceAjv, join(targetModules, 'ajv'), { recursive: true });
}
console.log(`Bootstrapped standalone Three.js ${pkg.version} into upstream/mechanica/node_modules`);
