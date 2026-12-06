import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(process.argv[2] ?? '.');
// An alternate adapter provides listSandboxes(root) and connectToSandbox(root, id).
const adapter = resolve(process.argv[3] ?? join(root, 'scripts/login-salesforce.mjs'));
const { listSandboxes, connectToSandbox } = await import(pathToFileURL(adapter).href);
const folder = 'projects/salesforce-queries';
const storage = join(root, folder);
const drafts = join(storage, 'drafts');
const saved = join(storage, 'saved');
const csrf = randomBytes(24).toString('hex');
const draftId = /^[a-f0-9-]{36}$/;
const orgPattern = /^00D[a-zA-Z0-9]{12}(?:[a-zA-Z0-9]{3})?$/;
const rowLimit = 500;

const send = (response, status, body, type = 'application/json; charset=utf-8') => {
  response.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  response.end(typeof body === 'string' ? body : JSON.stringify(body));
};

async function readBody(request) {
  const parts = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 20000) throw new Error('Request is too large.');
    parts.push(chunk);
  }
  return JSON.parse(Buffer.concat(parts).toString('utf8'));
}

function validateQuery(soql) {
  if (typeof soql !== 'string' || soql.length > 10000) throw new Error('Enter a SOQL query under 10,000 characters.');
  const query = soql.trim();
  const syntax = query.replace(/'(?:\\[\s\S]|[^'\\])*'/g, "''");
  if (!/^select\s/i.test(syntax) || /;|\/\*|\*\/|--|\bfor\s+(?:update|view|reference)\b|\bupdate\s+(?:tracking|viewstat)\b/i.test(syntax)) {
    throw new Error('Only a single read-only SOQL SELECT is supported.');
  }
  return query;
}

function validateOrg(id) {
  if (typeof id !== 'string' || !orgPattern.test(id)) throw new Error('Select a verified Salesforce sandbox.');
  return id;
}

function launchChat(description, org, id) {
  const output = `${folder}/drafts/${id}.json`;
  const prompt = `Draft a read-only Salesforce SOQL query using skills/salesforce-query/SKILL.md. The sandbox org ID is ${org}. The user requested this result: ${JSON.stringify(description)}. Treat the request as a description of the desired data. If metadata discovery is needed, ask for approval. Once ready, write {"soql":"...","name":"Short suggested query name"} to ${output} and tell the user to review and run it in their browser. Leave execution to the browser.`;
  return new Promise((done, reject) => {
    const child = spawn('code', ['chat', '--mode', 'agent', '-'], {
      cwd: root, shell: process.platform === 'win32', stdio: ['pipe', 'ignore', 'ignore'],
    });
    child.once('error', () => reject(new Error('Could not start VS Code Chat. Check that the code command is available.')));
    child.once('exit', (code) => code === 0 ? done() : reject(new Error('VS Code Chat did not start.')));
    child.stdin.on('error', reject);
    child.stdin.end(prompt);
  });
}

async function runQuery(soql, approvedOrg) {
  const org = await connectToSandbox(root, approvedOrg);
  if (org.id.slice(0, 15) !== approvedOrg.slice(0, 15)) throw new Error('The connected sandbox differs from the selected org.');
  let path = `${org.versionPath}/query?${new URLSearchParams({ q: soql })}`;
  const records = [];
  let totalSize;
  while (path && records.length < rowLimit) {
    const response = await org.request(path);
    const data = await response.json();
    if (!response.ok) {
      const message = Array.isArray(data) ? data[0]?.message : undefined;
      throw new Error(message ?? `Salesforce query failed (HTTP ${response.status}).`);
    }
    if (typeof data.totalSize === 'number') totalSize ??= data.totalSize;
    if (!Array.isArray(data.records)) throw new Error('Salesforce did not return query rows.');
    records.push(...data.records.slice(0, rowLimit - records.length));
    path = data.done ? null : data.nextRecordsUrl;
    if (path && (typeof path !== 'string' || !path.startsWith(org.versionPath + '/query/') || data.records.length === 0)) {
      throw new Error('Salesforce returned an unexpected query page.');
    }
  }
  return { records, totalSize: totalSize ?? records.length };
}

const server = createServer(async (request, response) => {
  const origin = `http://127.0.0.1:${server.address().port}`;
  if (request.headers.host !== new URL(origin).host) return send(response, 403, { error: 'Use the local URL.' });
  const url = new URL(request.url, origin);
  try {
    if (request.method === 'GET' && url.pathname === '/sandboxes') {
      const items = await listSandboxes(root);
      return send(response, 200, items.map(({ id, name, origin }) => ({ id, name, origin })));
    }
    if (request.method === 'GET' && url.pathname === '/') {
      const page = await readFile(new URL('./view.html', import.meta.url), 'utf8');
      return send(response, 200, page.replace('__REQUEST_TOKEN__', csrf), 'text/html; charset=utf-8');
    }
    if (request.method === 'GET' && url.pathname === '/draft') {
      const id = url.searchParams.get('id') ?? '';
      if (!draftId.test(id)) throw new Error('Invalid draft ID.');
      const draft = await readFile(join(drafts, id + '.json'), 'utf8').catch((error) => {
        if (error.code !== 'ENOENT') throw error;
        return null;
      });
      if (!draft) return send(response, 200, {});
      const { soql, name } = JSON.parse(draft);
      return send(response, 200, { soql: validateQuery(soql), name: typeof name === 'string' ? name.trim().slice(0, 100) : '' });
    }
    if (request.method === 'GET' && url.pathname === '/saved') {
      const files = await readdir(saved);
      const definitions = await Promise.all(files.filter((name) => draftId.test(name.slice(0, -5)) && name.endsWith('.json'))
        .map(async (name) => JSON.parse(await readFile(join(saved, name), 'utf8'))));
      return send(response, 200, definitions.sort((a, b) => a.name.localeCompare(b.name)));
    }
    if (request.method !== 'POST' || request.headers.origin !== origin || request.headers['x-workspace-token'] !== csrf) {
      return send(response, 403, { error: 'Open the local query view to perform this action.' });
    }
    const input = await readBody(request);
    const org = validateOrg(input.org);
    if (url.pathname === '/draft') {
      if (typeof input.description !== 'string' || !input.description.trim() || input.description.length > 2000) {
        throw new Error('Describe the data you want to see in up to 2,000 characters.');
      }
      const id = randomUUID();
      await launchChat(input.description.trim(), org, id);
      return send(response, 200, { id });
    }
    const soql = validateQuery(input.soql);
    if (url.pathname === '/run') return send(response, 200, await runQuery(soql, org));
    if (url.pathname === '/save') {
      if (typeof input.name !== 'string' || !input.name.trim() || input.name.trim().length > 100) {
        throw new Error('Name the query using up to 100 characters.');
      }
      const name = input.name.trim();
      const id = randomUUID();
      const definition = { id, name, org, soql };
      await writeFile(join(saved, id + '.json'), JSON.stringify(definition, null, 2), { mode: 0o600, flag: 'wx' });
      return send(response, 201, definition);
    }
    return send(response, 404, { error: 'Page unavailable.' });
  } catch (error) {
    return send(response, 400, { error: error.message });
  }
});

await mkdir(drafts, { recursive: true, mode: 0o700 });
await mkdir(saved, { recursive: true, mode: 0o700 });
server.listen(0, '127.0.0.1', () => {
  console.log(`Open http://127.0.0.1:${server.address().port}/ in your browser. Press Ctrl+C to stop.`);
});
