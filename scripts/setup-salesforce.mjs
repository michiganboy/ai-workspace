import { spawnSync } from 'node:child_process';
import { readFile, writeFile, lstat, mkdir, mkdtemp, link, rm, chmod } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const keys = join(root, 'keys');
const key = join(keys, 'salesforce.key');
const cert = join(keys, 'salesforce.crt');

async function exists(path) {
  try {
    await lstat(path);
    return true;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return false;
  }
}

async function setup() {
  try {
    const template = await readFile(join(root, '.env.example'));
    await writeFile(join(root, '.env'), template, { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }

  await mkdir(keys, { recursive: true, mode: 0o700 });
  if (!(await lstat(keys)).isDirectory()) {
    throw new Error('keys/ must be a local directory.');
  }

  const [hasKey, hasCert] = await Promise.all([exists(key), exists(cert)]);
  if (hasKey !== hasCert) {
    throw new Error('The Salesforce key pair is incomplete. Restore the matching file before retrying.');
  }

  if (!hasKey) {
    const scratch = await mkdtemp(join(keys, '.setup-'));
    const tempKey = join(scratch, 'salesforce.key');
    const tempCert = join(scratch, 'salesforce.crt');
    try {
      const result = spawnSync('openssl', [
        'req', '-x509', '-newkey', 'rsa:2048', '-sha256', '-nodes',
        '-days', '365', '-subj', '/CN=AI Workspace Sandbox',
        '-keyout', tempKey, '-out', tempCert,
      ], { stdio: ['ignore', 'ignore', 'pipe'] });
      if (result.error) throw result.error;
      if (result.status !== 0) throw new Error('OpenSSL could not generate the Salesforce key pair.');
      await chmod(tempKey, 0o600);
      await link(tempKey, key);
      try {
        await link(tempCert, cert);
      } catch (error) {
        await rm(key);
        throw error;
      }
    } finally {
      await rm(scratch, { recursive: true, force: true });
    }
  }

  console.log('Salesforce setup files are ready in keys/ and .env.');
}

setup().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
