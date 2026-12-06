import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

let name;
try {
  name = parseEnv(readFileSync(new URL('../.env', import.meta.url), 'utf8')).WORKSPACE_USER_NAME?.trim();
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const hour = new Date().getHours();
const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
const validName = name && name.length <= 80 && !/[\p{Cc}\p{Cf}]/u.test(name);
console.log(JSON.stringify({ name: validName ? name : null, greeting }));
