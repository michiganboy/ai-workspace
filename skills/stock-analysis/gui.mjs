import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { readFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import { render } from './dashboard.mjs';

const workspace = resolve(process.argv[2] ?? '.');
const example = new URL('./nvda-example.json', import.meta.url);
const symbols = /^[A-Z][A-Z0-9.\-$]{0,11}$/;
const send = (response, status, body, type = 'application/json; charset=utf-8') => {
  response.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  response.end(typeof body === 'string' ? body : JSON.stringify(body));
};
const html = 'text/html; charset=utf-8';
const token = randomBytes(24).toString('hex');
const jobs = new Map();
let directory;

async function getDirectory() {
  const base = 'https://www.nasdaqtrader.com/dynamic/SymDir/';
  const lists = await Promise.allSettled(['nasdaqlisted.txt', 'otherlisted.txt'].map(async (name) => {
    const response = await fetch(base + name, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error('Symbol directory unavailable.');
    const [header, ...lines] = (await response.text()).trim().split(/\r?\n/);
    const columns = header.split('|');
    const companyIndex = columns.indexOf('Security Name');
    const testIndex = columns.indexOf('Test Issue');
    if (companyIndex < 0 || testIndex < 0) return [];
    return lines.flatMap((line) => {
      const fields = line.split('|');
      const symbol = fields[0];
      return symbols.test(symbol) && fields[testIndex] === 'N' && fields[companyIndex]
        ? [{ symbol, name: fields[companyIndex] }] : [];
    });
  }));
  const entries = lists.flatMap((result) => result.status === 'fulfilled' ? result.value : []);
  if (!entries.length) {
    directory = undefined;
    return [{ symbol: 'NVDA', name: 'NVIDIA Corporation' }];
  }
  return entries;
}

function launchChat(symbol, folder) {
  const message = `Start a stock research project for ${symbol}. Follow the stock-analysis skill in skills/stock-analysis/SKILL.md. The user selected a new research request in the browser. Present the plan for approval in chat. After approval create or use ${folder}, write analysis.json there, and render stock-report.html there. The browser is waiting for this file.`;
  return new Promise((resolveLaunch, reject) => {
    // The Windows VS Code launcher is a batch shim. Prompt text goes through stdin.
    const child = spawn('code', ['chat', '--mode', 'agent', '-'], {
      cwd: workspace, stdio: ['pipe', 'ignore', 'ignore'], shell: process.platform === 'win32',
    });
    child.once('error', reject);
    child.once('exit', (code) => {
      if (code === 0) resolveLaunch();
      else reject(new Error('VS Code chat did not start. Check that code chat is available in your terminal.'));
    });
    child.stdin.on('error', reject);
    child.stdin.end(message);
  });
}

const server = createServer(async (request, response) => {
  const origin = `http://127.0.0.1:${server.address().port}`;
  if (request.headers.host !== new URL(origin).host) return send(response, 403, { error: 'Open the local URL printed in the terminal.' });
  const url = new URL(request.url, origin);
  const theme = url.searchParams.get('theme') === 'light' ? 'light' : 'dark';
  const print = url.searchParams.get('print') === '1';
  const embed = (html) => html.replace(/<html\b[^>]*>/i,
    `<html lang="en" data-theme="${theme}" ${print ? 'data-autoprint' : 'data-embedded'}>`);
  try {
    if (request.method === 'GET' && url.pathname === '/') {
      const page = await readFile(new URL('./gui.html', import.meta.url), 'utf8');
      return send(response, 200, page.replace('__REQUEST_TOKEN__', token), html);
    }
    if (request.method === 'GET' && url.pathname === '/example') {
      return send(response, 200, embed(render(JSON.parse(await readFile(example, 'utf8')))), html);
    }
    if (request.method === 'GET' && url.pathname === '/symbols') {
      const query = url.searchParams.get('q')?.trim().toUpperCase() ?? '';
      if (!query || query.length > 80) return send(response, 200, []);
      const entries = await (directory ??= getDirectory());
      const score = (entry) => entry.symbol === query ? 0 : entry.symbol.startsWith(query) ? 1
        : entry.name.toUpperCase().startsWith(query) ? 2 : 3;
      const matches = entries.filter(({ symbol, name }) => symbol.startsWith(query) || name.toUpperCase().includes(query));
      return send(response, 200, matches.sort((a, b) => score(a) - score(b)).slice(0, 10));
    }
    const symbol = url.searchParams.get('symbol') ?? '';
    if (!symbols.test(symbol)) return send(response, 400, { error: 'Choose a company or enter its exchange ticker.' });
    const folder = `projects/stock-${symbol.toLowerCase().replaceAll('.', '-dot-').replaceAll('$', '-dollar-').replace(/-+$/, '-class')}`;
    const report = join(workspace, folder, 'stock-report.html');
    if (request.method === 'POST' && url.pathname === '/research') {
      if (request.headers.origin !== origin || request.headers['x-workspace-token'] !== token) {
        return send(response, 403, { error: 'Open the local workspace GUI to start research.' });
      }
      const started = Date.now();
      await launchChat(symbol, folder);
      jobs.set(symbol, started);
      return send(response, 200, { folder });
    }
    if (request.method === 'GET' && ['/status', '/report'].includes(url.pathname)) {
      const modified = await stat(report).then((file) => file.mtimeMs, (error) => {
        if (error.code === 'ENOENT') return 0;
        throw error;
      });
      const ready = jobs.has(symbol) && modified >= jobs.get(symbol);
      if (url.pathname === '/status') return send(response, 200, { ready });
      if (ready) {
        const page = print ? render(JSON.parse(await readFile(join(workspace, folder, 'analysis.json'), 'utf8')))
          : await readFile(report, 'utf8');
        return send(response, 200, embed(page), html);
      }
      return send(response, 404, { error: 'Report is pending.' });
    }
    return send(response, 404, { error: 'Page unavailable.' });
  } catch (error) {
    return send(response, 500, { error: error.code === 'ENOENT' && url.pathname === '/research'
      ? 'The code command is unavailable. In VS Code Chat, run /stock-analysis with the ticker.'
      : error.message });
  }
});

server.listen(0, '127.0.0.1', () => {
  console.log(`Open http://127.0.0.1:${server.address().port}/ in your browser. Press Ctrl+C to stop.`);
});
