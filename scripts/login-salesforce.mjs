import { sign } from 'node:crypto';
import { open, readFile, unlink } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs, parseEnv, TextDecoder } from 'node:util';

const sandboxLogin = 'https://test.salesforce.com';
const sandboxOrigin = /^https:\/\/[a-z0-9-]+\.sandbox\.my\.salesforce\.com$/i;
const orgId = /^00D[a-z0-9]{12}(?:[a-z0-9]{3})?$/i;
const get = (url, options = {}) => fetch(url, {
  ...options,
  redirect: 'error',
  signal: AbortSignal.timeout(30000),
});
const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

export async function connect() {
  const config = parseEnv(await readFile(new URL('../.env', import.meta.url), 'utf8'));
  const required = ['SF_CLIENT_ID', 'SF_USERNAME', 'SF_INSTANCE_URL', 'SF_LOGIN_URL'];
  const missing = required.filter((name) => !config[name]?.trim());
  if (missing.length) throw new Error(`Fill in .env before signing in: ${missing.join(', ')}.`);
  if (!sandboxOrigin.test(config.SF_INSTANCE_URL)) {
    throw new Error('SF_INSTANCE_URL must be the sandbox My Domain HTTPS origin.');
  }
  if (config.SF_LOGIN_URL !== sandboxLogin && config.SF_LOGIN_URL !== config.SF_INSTANCE_URL) {
    throw new Error('SF_LOGIN_URL must be https://test.salesforce.com or the configured sandbox origin.');
  }

  const key = await readFile(new URL('../keys/salesforce.key', import.meta.url));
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
  const query = new URLSearchParams({ q: 'SELECT Id, IsSandbox FROM Organization' });
  const verification = await request(`${versionPath}/query?${query}`);
  if (!verification.ok) throw new Error(`Salesforce API verification failed (HTTP ${verification.status}). Check the user’s API permissions.`);
  const [org] = (await verification.json()).records ?? [];
  if (org?.IsSandbox !== true || !orgId.test(org.Id ?? '')) {
    throw new Error('The API response did not verify a Salesforce sandbox org.');
  }

  return { id: org.Id, versionPath, request };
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
    const org = await connect();
    console.log(`Salesforce API verified for sandbox org ${org.id} using ${org.versionPath}.`);
    return;
  }
  if (action !== 'request' || positionals.length !== 3
      || !['GET', 'HEAD', 'POST', 'PATCH', 'PUT', 'DELETE'].includes(method)
      || !path?.startsWith('/services/') || !orgId.test(values['org-id'] ?? '')
      || (values['body-file'] && ['GET', 'HEAD'].includes(method))) {
    throw new Error('Usage: salesforce:login or salesforce:api -- METHOD /services/... --org-id <approved-org-id> [--body-file <path>] [--content-type <type>] [--output <path>]');
  }

  const org = await connect();
  if (org.id.slice(0, 15) !== values['org-id'].slice(0, 15)) {
    throw new Error('The sandbox org ID differs from the approved target.');
  }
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
