import { readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const mermaidPath = fileURLToPath(new URL('mermaid.min.js', import.meta.resolve('mermaid')));
const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const diagramText = (value) => String(value).replace(/\s+/g, ' ').trim()
  .replace(/["`#<>|&\\]/g, (character) => ({
    '"': '”', '`': '’', '#': '＃', '<': '‹', '>': '›', '|': '/', '&': '＆', '\\': '/',
  })[character]);
const types = new Set(['start', 'decision', 'action', 'fault', 'object', 'group', 'permission', 'record']);
const labels = { flow: 'Flow map', object: 'Object map', permissions: 'Permissions map' };
const links = (sources) => sources.map(({ label, url }) => {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:') throw new Error('Use HTTPS source links.');
  return `<li><a href="${escape(parsed.href)}">${escape(label)}</a></li>`;
}).join('');

function makeGraph(data) {
  if (!Object.hasOwn(labels, data.kind) || !data.nodes.length || data.nodes.length > 75
      || data.edges.length > 150 || new Set(data.nodes.map(({ id }) => id)).size !== data.nodes.length) {
    throw new Error('Provide a supported map with 1–75 unique nodes and up to 150 edges.');
  }
  const ids = new Map(data.nodes.map(({ id }, index) => [id, `m${index}`]));
  const declarations = data.nodes.map(({ id, label, type }) => {
    const internal = ids.get(id);
    if (!types.has(type)) throw new Error(`Unknown node type: ${type}`);
    const text = `"${diagramText(label)}"`;
    const shape = type === 'decision' ? `{${text}}` : type === 'start' ? `([${text}])` : `[${text}]`;
    return `${internal}${shape}:::${type}`;
  });
  const connectors = data.edges.map(({ from, to, label }) => {
    if (!ids.has(from) || !ids.has(to)) throw new Error('An edge points to an unknown node.');
    return `${ids.get(from)} -->${label ? `|"${diagramText(label)}"|` : ''} ${ids.get(to)}`;
  });
  const styles = [
    'classDef start fill:#d7f0eb,stroke:#4a9387,color:#163a34',
    'classDef decision fill:#fff0cb,stroke:#bf8a2a,color:#513700',
    'classDef action fill:#e4eefb,stroke:#688db8,color:#203b5f',
    'classDef fault fill:#fce5e5,stroke:#ba7375,color:#632a31',
    'classDef object fill:#dbe8fd,stroke:#567aaf,color:#1c3c67',
    'classDef group fill:#e9e3fa,stroke:#8d78be,color:#403060',
    'classDef permission fill:#dcf3e9,stroke:#589880,color:#164b3d',
    'classDef record fill:#fcf0da,stroke:#ba975e,color:#58411d',
  ];
  return ['flowchart LR', ...declarations, ...connectors, ...styles].join('\n');
}

async function renderGraph(graph) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><html><body></body></html>');
    await page.addScriptTag({ path: mermaidPath });
    return await page.evaluate(async (source) => {
      window.mermaid.initialize({
        startOnLoad: false, securityLevel: 'strict', theme: 'base', htmlLabels: false,
        themeVariables: { fontFamily: 'system-ui, sans-serif', lineColor: '#678097', edgeLabelBackground: '#eaf2f8' },
        flowchart: { useMaxWidth: false, curve: 'basis', nodeSpacing: 36, rankSpacing: 64 },
      });
      return (await window.mermaid.render('metadata-map', source)).svg;
    }, graph);
  } finally {
    await browser.close();
  }
}

function makePage(data, graph) {
  const list = (items) => `<ul>${items.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>`;
  const byId = new Map(data.nodes.map((node) => [node.id, node]));
  const details = data.nodes.map((node, index) => {
    const connections = data.edges.filter(({ from, to }) => from === node.id || to === node.id)
      .map(({ from, to, label }) => `${byId.get(from).label} → ${byId.get(to).label}${label ? ` · ${label}` : ''}`);
    return `<article id="detail-${index}" ${index ? 'hidden' : ''}><p class="kind">${escape(node.type)}</p>
      <h2>${escape(node.label)}</h2>${list(node.details)}
      ${connections.length ? `<h3>Connections</h3>${list(connections)}` : ''}</article>`;
  }).join('');

  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(data.title)} · ${labels[data.kind]}</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#eef4f8;color:#1b3045;font:15px/1.55 system-ui,sans-serif}
main{max-width:1450px;margin:auto;padding:32px 22px 46px}h1,h2,h3,p{margin:0}
h1{font-size:clamp(2rem,5vw,3.3rem);line-height:1.08;letter-spacing:-.045em;margin-top:4px}
h2{font-size:1.2rem}h3{font-size:.95rem;margin-top:.8rem}a{color:#146285}.kind,.subtitle{color:#4f6578}
.kind{font-size:.8rem;font-weight:750;text-transform:uppercase}.subtitle{margin:.55rem 0}.summary{max-width:80ch}
.layout{display:grid;gap:14px;grid-template-columns:minmax(0,3fr) minmax(235px,1fr);margin-top:1.2rem;align-items:start}
.panel{background:#fff;border:1px solid #cddde8;border-radius:12px;min-width:0;overflow:hidden}
.toolbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:12px;border-bottom:1px solid #cddde8}
.toolbar label{font-weight:700;margin-right:4px}select,button{border:1px solid #9eb7c9;border-radius:6px;color:#24445d;background:#f3f8fb;padding:6px 9px;font:inherit}
button{cursor:pointer;min-width:38px}.graph{overflow:auto;padding:14px;text-align:center;min-height:260px}
.graph svg{display:inline-block;min-width:100%;height:auto;vertical-align:middle}
.graph .node{cursor:pointer}.graph .node.active>rect,.graph .node.active>polygon,.graph .node.active>path{stroke:#0d547a!important;stroke-width:3px!important}
.inspector,.footer{padding:15px}.footer{margin-top:14px}ul{padding-left:20px;margin:.45rem 0 .75rem}
@media(max-width:780px){.layout{grid-template-columns:1fr}}
@media print{.toolbar{display:none}.layout{display:block}.graph svg{width:100%!important;min-width:0}.inspector article[hidden]{display:block}.inspector article{break-inside:avoid;margin-top:12px}}
</style>
<main><p class="kind">${labels[data.kind]}</p><h1>${escape(data.title)}</h1>
<p class="subtitle">${escape(data.subtitle)}</p><p class="summary">${escape(data.summary)}</p>
<div class="layout"><section class="panel" aria-label="Relationship diagram">
<div class="toolbar"><label for="node">Inspect</label><select id="node">${data.nodes.map(({ label }, index) => `<option value="${index}">${escape(label)}</option>`).join('')}</select>
<button id="zoom-out" type="button" aria-label="Zoom out">−</button><button id="zoom-in" type="button" aria-label="Zoom in">+</button></div>
<div class="graph">${graph}</div></section>
<aside class="panel inspector" aria-label="Node details" aria-live="polite">${details}</aside></div>
<section class="panel footer"><h2>Coverage</h2>${list(data.coverage)}
<h2>Sources</h2><ul>${links(data.sources)}</ul></section></main>
<script>
const picker = document.getElementById('node');
const svg = document.querySelector('.graph svg');
const nodes = Array.from(svg.querySelectorAll('g.node'));
function indexOf(node) { return node.id.match(/(?:^|-)flowchart-m(\\d+)-/)?.[1]; }
function select(index) {
  picker.value = index;
  for (const item of document.querySelectorAll('.inspector article')) item.hidden = item.id !== 'detail-' + index;
  for (const node of nodes) node.classList.toggle('active', indexOf(node) === String(index));
}
picker.addEventListener('change', () => select(picker.value));
for (const node of nodes) {
  const index = indexOf(node);
  if (index !== undefined) node.addEventListener('click', () => select(index));
}
let zoom = 100;
for (const [id, delta] of [['zoom-out', -20], ['zoom-in', 20]]) {
  document.getElementById(id).addEventListener('click', () => {
    zoom = Math.max(60, Math.min(220, zoom + delta));
    svg.style.width = zoom + '%';
    svg.style.minWidth = '0';
  });
}
select('0');
</script></html>`;
}

try {
  const input = resolve(process.argv[2] ?? 'map.json');
  const data = JSON.parse(await readFile(input, 'utf8'));
  const svg = await renderGraph(makeGraph(data));
  const output = join(dirname(input), basename(input, extname(input)) + '.html');
  await writeFile(output, makePage(data, svg));
  console.log(pathToFileURL(output).href);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
