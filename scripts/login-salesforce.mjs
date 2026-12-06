import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { fileURLToPath } from 'node:url';

const sf = fileURLToPath(new URL('../node_modules/@salesforce/cli/bin/run.js', import.meta.url));

try {
  const config = parseEnv(readFileSync(new URL('../.env', import.meta.url), 'utf8'));
  const required = ['SF_CLIENT_ID', 'SF_USERNAME', 'SF_INSTANCE_URL', 'SF_LOGIN_URL', 'SF_ORG_ALIAS'];
  const missing = required.filter((name) => !config[name]?.trim());
  if (missing.length) throw new Error(`Fill in .env before signing in: ${missing.join(', ')}.`);

  const sandboxDomain = /^https:\/\/[a-z0-9-]+\.sandbox\.my\.salesforce\.com$/i;
  if (!sandboxDomain.test(config.SF_INSTANCE_URL)) {
    throw new Error('SF_INSTANCE_URL must be the sandbox My Domain HTTPS origin.');
  }
  if (config.SF_LOGIN_URL !== 'https://test.salesforce.com'
      && config.SF_LOGIN_URL !== config.SF_INSTANCE_URL) {
    throw new Error('SF_LOGIN_URL must be https://test.salesforce.com or the configured sandbox origin.');
  }

  const result = spawnSync(process.execPath, [sf,
    'org', 'login', 'jwt',
    '--client-id', config.SF_CLIENT_ID,
    '--username', config.SF_USERNAME,
    '--jwt-key-file', fileURLToPath(new URL('../keys/salesforce.key', import.meta.url)),
    '--instance-url', config.SF_LOGIN_URL,
    '--alias', config.SF_ORG_ALIAS,
  ], { encoding: 'utf8' });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error('Salesforce JWT sign-in failed. Check the app certificate, user pre-authorization, and .env settings.');
  }

  const query = spawnSync(process.execPath, [sf,
    'data', 'query',
    '--target-org', config.SF_ORG_ALIAS,
    '--query', 'SELECT Id, IsSandbox FROM Organization',
    '--json',
  ], { encoding: 'utf8' });
  if (query.error) throw query.error;
  if (query.status !== 0) {
    throw new Error('Salesforce sign-in succeeded, but the API query failed. Check the sandbox user’s API access.');
  }

  const [org] = JSON.parse(query.stdout).result?.records ?? [];
  if (org?.IsSandbox !== true || !/^00D[a-zA-Z0-9]{12}(?:[a-zA-Z0-9]{3})?$/.test(org.Id)) {
    throw new Error('The API response did not verify a Salesforce sandbox org.');
  }
  console.log(`Salesforce API verified for sandbox org ${org.Id}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
