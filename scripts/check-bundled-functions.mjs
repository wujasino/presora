/**
 * Bundles every Netlify function the way a deploy does and loads each one in
 * its own process. Nothing is invoked: this only proves each function starts.
 *
 * Unit tests import the source files, so they miss failures that appear only
 * after bundling: require() in an ES module, an ESM-only dependency, or a
 * module-level crash when a variable is set only under its fallback name. All
 * of these reach production as a 502 on every request.
 *
 * Needs @netlify/zip-it-and-ship-it (installed by the CI step, not a project
 * dependency): npm install --no-save --legacy-peer-deps @netlify/zip-it-and-ship-it
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

if (process.argv[2] === '--load') {
  const mod = await import(pathToFileURL(process.argv[3]).href);
  if (typeof (mod.handler ?? mod.default?.handler ?? mod.default) !== 'function') throw new Error('No handler exported');
  process.exit(0);
}

const { zipFunctions } = await import('@netlify/zip-it-and-ship-it');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'presora-functions-'));
let failed = 0;
try {
  const bundled = await zipFunctions(path.join(root, 'netlify/functions'), out, {
    archiveFormat: 'none',
    basePath: root,
    repositoryRoot: root,
    // Keep in step with [functions] and NODE_VERSION in netlify.toml.
    config: { '*': { nodeBundler: 'nft', nodeVersion: '22' } },
  });

  // Dummy values, under the fallback names only, and nothing inherited.
  const env = {
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
    VITE_SUPABASE_URL: 'https://placeholder.supabase.co',
    VITE_SUPABASE_ANON_KEY: 'placeholder',
    SUPABASE_SERVICE_ROLE_KEY: 'placeholder',
    STRIPE_SECRET_KEY: 'sk_test_placeholder',
  };

  const load = ({ name }) => new Promise((resolve) => {
    const dir = path.join(out, name);
    const entry = [`${name}.js`, `${name}.mjs`, `netlify/functions/${name}.js`, `netlify/functions/${name}.mjs`]
      .map((file) => path.join(dir, file))
      .find((file) => fs.existsSync(file));
    if (!entry) return resolve(`FAIL ${name}: no entry file`);
    // AWS Lambda's Node 22 runtime turns require() of ES modules off.
    const args = ['--no-experimental-require-module', fileURLToPath(import.meta.url), '--load', entry];
    execFile(process.execPath, args, { env, timeout: 30_000 }, (error, _stdout, stderr) => {
      if (!error) return resolve(null);
      const reason = stderr.split('\n').find((line) => /Error/.test(line)) ?? 'did not load in time';
      resolve(`FAIL ${name}: ${reason.trim()}`);
    });
  });

  const queue = [...bundled];
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const failure = await load(queue.shift());
      if (!failure) continue;
      failed += 1;
      console.error(failure);
    }
  }));

  if (!bundled.length) throw new Error('No functions were bundled');
  console.log(`${bundled.length - failed} of ${bundled.length} functions load after bundling`);
} finally {
  fs.rmSync(out, { recursive: true, force: true });
}
process.exitCode = failed ? 1 : 0;
