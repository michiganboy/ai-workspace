import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

try {
  const name = parseEnv(readFileSync(new URL('../.env', import.meta.url), 'utf8')).WORKSPACE_USER_NAME?.trim();
  if (name && !/[\p{Cc}\p{Cf}]/u.test(name) && name.length <= 80) {
    console.log(JSON.stringify({ name }));
  } else {
    console.log(JSON.stringify({ name: null }));
  }
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  console.log(JSON.stringify({ name: null }));
}
