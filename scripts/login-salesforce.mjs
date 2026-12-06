import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { fileURLToPath } from 'node:url';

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

  const result = spawnSync('sf', [
    'org', 'login', 'jwt',
    '--client-id', config.SF_CLIENT_ID,
    '--username', config.SF_USERNAME,
    '--jwt-key-file', fileURLToPath(new URL('../keys/salesforce.key', import.meta.url)),
    '--instance-url', config.SF_LOGIN_URL,
    '--alias', config.SF_ORG_ALIAS,
  ], { stdio: 'inherit' });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
