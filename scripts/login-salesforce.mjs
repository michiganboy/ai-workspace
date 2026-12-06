import { randomUUID, sign } from 'node:crypto';
import { open, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs, parseEnv, TextDecoder } from 'node:util';

const workspace = fileURLToPath(new URL('../', import.meta.url));
const registryName = '.salesforce-sandboxes.json';
const profileName = /^\.env\.sandbox\.([a-z0-9][a-z0-9-]{0,49})$/;
const sandboxLogin = 'https://test.salesforce.com';
const sandboxOrigin = /^https:\/\/[a-z0-9-]+\.sandbox\.my\.salesforce\.com$/i;
const orgId = /^00D[a-z0-9]{12}(?:[a-z0-9]{3})?$/i;
const get = (url, options = {}) => fetch(url, {
  ...options,
  redirect: 'error',
  signal: AbortSignal.timeout(30000),
});
const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

export async function connect(root = workspace, profile = '.env') {
  if (profile !== '.env' && !profileName.test(profile)) {
    throw new Error('Invalid Salesforce sandbox profile.');
  }
  const config = parseEnv(await readFile(join(root, profile), 'utf8'));
  const required = ['SF_CLIENT_ID', 'SF_USERNAME', 'SF_INSTANCE_URL', 'SF_LOGIN_URL'];
  const missing = required.filter((name) => !config[name]?.trim());
  if (missing.length) throw new Error(`Fill in the sandbox profile before signing in: ${missing.join(', ')}.`);
  if (!sandboxOrigin.test(config.SF_INSTANCE_URL)) {
    throw new Error('SF_INSTANCE_URL must be the sandbox My Domain HTTPS origin.');
  }
  if (config.SF_LOGIN_URL !== sandboxLogin && config.SF_LOGIN_URL !== config.SF_INSTANCE_URL) {
    throw new Error('SF_LOGIN_URL must be https://test.salesforce.com or the configured sandbox origin.');
  }

  const key = await readFile(join(root, 'keys', 'salesforce.key'));
  const claims = {
    iss: config.SF_CLIENT_ID,
    sub: config.SF_USERNAME,
    aud: sandboxLogin,
    exp: Math.floor(Date.now() / 1000) + 120,
  };
  const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode(claims)}`;
  const assertion = `${unsigned}.${sign('RSA-SHA256', Buffer.from(unsigned), key).toString('base64url')}`;
  const exchange = await get(new URL('/services/oauth2/token', config.SF_LOGIN_URL), {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  if (!exchange.ok) {
    throw new Error(`Salesforce JWT exchange failed (HTTP ${exchange.status}). Check the certificate, app access, and sandbox settings.`);
  }
  const { access_token: token } = await exchange.json();
  if (typeof token !== 'string' || !token) throw new Error('Salesforce did not return an access token.');

  const request = (path, { method = 'GET', body, contentType } = {}) => {
    const url = new URL(path, config.SF_INSTANCE_URL);
    if (url.origin !== config.SF_INSTANCE_URL || !url.pathname.startsWith('/services/') || url.hash
        || /^\/services\/oauth2(?:\/|$)/i.test(url.pathname)) {
      throw new Error('Use a Salesforce API path under /services/ on the configured sandbox.');
    }
    const headers = { Authorization: `Bearer ${token}` };
    if (body !== undefined) headers['Content-Type'] = contentType ?? 'application/json';
    return get(url, { method, headers, body });
  };

  const versionsResponse = await request('/services/data/');
  if (!versionsResponse.ok) throw new Error(`Salesforce API version discovery failed (HTTP ${versionsResponse.status}).`);
  const versions = await versionsResponse.json();
  const version = Math.max(...versions.map((entry) => Number(entry.version)).filter(Number.isFinite));
  if (!Number.isFinite(version)) throw new Error('Salesforce did not advertise a supported REST API version.');

  const versionPath = `/services/data/v${version.toFixed(1)}`;
  const query = new URLSearchParams({ q: 'SELECT Id, Name, IsSandbox FROM Organization' });
  const verification = await request(`${versionPath}/query?${query}`);
  if (!verification.ok) throw new Error(`Salesforce API verification failed (HTTP ${verification.status}). Check the user’s API permissions.`);
  const [org] = (await verification.json()).records ?? [];
  if (org?.IsSandbox !== true || !orgId.test(org.Id ?? '')) {
    throw new Error('The API response did not verify a Salesforce sandbox org.');
  }

  return {
    id: org.Id, name: typeof org.Name === 'string' ? org.Name.trim() : '',
    origin: config.SF_INSTANCE_URL, versionPath, request,
  };
}

export async function listSandboxes(root = workspace) {
  const file = await readFile(join(root, registryName), 'utf8').catch((error) => {
    if (error.code === 'ENOENT') return '[]';
    throw error;
  });
  return JSON.parse(file);
}

export async function connectToSandbox(root, id) {
  const found = (await listSandboxes(root)).find((item) => item.id.slice(0, 15) === id.slice(0, 15));
  if (!found) throw new Error('This sandbox has not been verified. Run Salesforce verification from onboarding.');
  const org = await connect(root, found.profile);
  if (org.id.slice(0, 15) !== id.slice(0, 15) || org.origin !== found.origin) {
    throw new Error('The connected sandbox changed. Run onboarding again before continuing.');
  }
  return org;
}

async function verifyConfiguredSandboxes(root) {
  const files = await readdir(root, { withFileTypes: true });
  const extra = files.filter((file) => file.isFile() && profileName.test(file.name))
    .map((file) => file.name).sort();
  const defaultConfig = await readFile(join(root, '.env'), 'utf8').then(parseEnv, (error) => {
    if (error.code === 'ENOENT') return {};
    throw error;
  });
  const hasDefault = ['SF_CLIENT_ID', 'SF_USERNAME', 'SF_INSTANCE_URL'].some((key) => defaultConfig[key]?.trim());
  const profiles = hasDefault || !extra.length ? ['.env', ...extra] : extra;
  const attempts = await Promise.allSettled(profiles.map((profile) => connect(root, profile)));
  const unique = new Map();
  for (const [index, attempt] of attempts.entries()) {
    const profile = profiles[index];
    if (attempt.status === 'rejected') {
      console.error(`${profile}: ${attempt.reason.message}`);
      continue;
    }
    const { id, name, origin, versionPath } = attempt.value;
    if (!unique.has(id.slice(0, 15))) unique.set(id.slice(0, 15), { id, name, origin, profile });
    console.log(`Salesforce API verified for sandbox org ${id} (${new URL(origin).hostname}) using ${versionPath}.`);
  }
  const registry = join(root, registryName);
  const temporary = registry + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temporary, JSON.stringify([...unique.values()], null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    await rename(temporary, registry);
  } finally {
    await unlink(temporary).catch((error) => { if (error.code !== 'ENOENT') throw error; });
  }
  if (!unique.size) process.exitCode = 1;
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      'org-id': { type: 'string' },
      'body-file': { type: 'string' },
      'content-type': { type: 'string' },
      'output': { type: 'string' },
    },
  });
  const [action = 'verify', method, path] = positionals;
  if (action === 'verify' && positionals.length <= 1 && !Object.keys(values).length) {
    await verifyConfiguredSandboxes(workspace);
    return;
  }
  if (action !== 'request' || positionals.length !== 3
      || !['GET', 'HEAD', 'POST', 'PATCH', 'PUT', 'DELETE'].includes(method)
      || !path?.startsWith('/services/') || !orgId.test(values['org-id'] ?? '')
      || (values['body-file'] && ['GET', 'HEAD'].includes(method))) {
    throw new Error('Usage: salesforce:login or salesforce:api -- METHOD /services/... --org-id <approved-org-id> [--body-file <path>] [--content-type <type>] [--output <path>]');
  }

  const org = await connectToSandbox(workspace, values['org-id']);
  const body = values['body-file'] ? await readFile(values['body-file']) : undefined;
  const output = values.output ? await open(values.output, 'wx', 0o600) : undefined;
  let requestSucceeded = false;
  try {
    const response = await org.request(path, { method, body, contentType: values['content-type'] });
    if (!response.ok) throw new Error(`Salesforce API request failed (HTTP ${response.status}).`);
    requestSucceeded = true;
    const data = Buffer.from(await response.arrayBuffer());
    if (output) {
      await output.writeFile(data);
      console.log(`Saved Salesforce response to ${values.output}.`);
    } else if (data.length) {
      console.log(new TextDecoder().decode(data));
    }
  } catch (error) {
    if (requestSucceeded) throw new Error(`Salesforce accepted the request, but the response could not be read or saved: ${error.message}`);
    throw error;
  } finally {
    await output?.close();
    if (output && !requestSucceeded) await unlink(values.output);
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
