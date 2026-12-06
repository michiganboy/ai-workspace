import selfsigned from 'selfsigned';
import { readFile, writeFile, lstat, mkdir, mkdtemp, link, rm } from 'node:fs/promises';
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
      const pair = await selfsigned.generate(
        [{ name: 'commonName', value: 'AI Workspace Sandbox' }],
        { keySize: 2048, algorithm: 'sha256', notAfterDate: new Date(Date.now() + 365 * 86400000) },
      );
      await writeFile(tempKey, pair.private, { mode: 0o600 });
      await writeFile(tempCert, pair.cert);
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
