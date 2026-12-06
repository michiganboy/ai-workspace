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

async function renderGraphs(graphs) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><html><body></body></html>');
    await page.addScriptTag({ path: mermaidPath });
    return await page.evaluate(async (sources) => {
      window.mermaid.initialize({
        startOnLoad: false, securityLevel: 'strict', theme: 'base', htmlLabels: false,
        themeVariables: { fontFamily: 'system-ui, sans-serif', lineColor: '#678097', edgeLabelBackground: '#eaf2f8' },
        flowchart: { useMaxWidth: false, curve: 'basis', nodeSpacing: 36, rankSpacing: 64 },
      });
      const diagrams = [];
      for (const [index, source] of sources.entries()) {
        diagrams.push((await window.mermaid.render('metadata-map-' + index, source)).svg);
      }
      return diagrams;
    }, graphs);
  } finally {
    await browser.close();
  }
}

function makePage(data, maps, graphs) {
  const list = (items) => `<ul>${items.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>`;
  const panels = maps.map((map, mapIndex) => {
    const byId = new Map(map.nodes.map((node) => [node.id, node]));
    const details = map.nodes.map((node, index) => {
      const connections = map.edges.filter(({ from, to }) => from === node.id || to === node.id)
        .map(({ from, to, label }) => `${byId.get(from).label} → ${byId.get(to).label}${label ? ` · ${label}` : ''}`);
      return `<article data-detail="${index}" ${index ? 'hidden' : ''}><p class="kind">${escape(node.type)}</p>
        <h2>${escape(node.label)}</h2>${list(node.details)}
        ${connections.length ? `<h3>Connections</h3>${list(connections)}` : ''}</article>`;
    }).join('');
    return `<section class="map-view" ${mapIndex ? 'hidden' : ''} aria-label="${escape(map.viewTitle)}">
      <h2 class="map-heading">${escape(map.viewTitle)}</h2>
      <div class="layout"><section class="panel" aria-label="Relationship diagram">
      <div class="toolbar"><label for="node-${mapIndex}">Inspect</label><select id="node-${mapIndex}">${map.nodes.map(({ label }, index) => `<option value="${index}">${escape(label)}</option>`).join('')}</select>
      <button data-zoom="out" type="button" aria-label="Zoom out">−</button><button data-zoom="in" type="button" aria-label="Zoom in">+</button>
      <button data-zoom="fit" type="button">Fit diagram</button>
      <span class="gesture-help">Wheel to zoom · Drag to pan</span></div>
      <div class="graph" tabindex="0" aria-label="Interactive diagram. Use the wheel to zoom and drag to pan.">${graphs[mapIndex]}</div></section>
      <aside class="panel inspector" aria-label="Node details" aria-live="polite">${details}</aside></div>
      </section>`;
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
button{cursor:pointer;min-width:38px}.graph{--fit-height:clamp(200px,55vh,560px);overflow:auto;padding:24px;max-height:calc(var(--fit-height) + 48px)}
.gesture-help{font-size:.8rem;color:#4f6578}.graph{cursor:grab}.graph.is-panning,.graph.is-panning .node{cursor:grabbing;user-select:none}
.graph svg{display:block;width:100%;max-height:var(--fit-height);height:auto;margin-inline:auto}
.view-picker{display:flex;gap:8px;align-items:center;margin-top:1rem}.map-heading{margin-top:1rem}.map-heading+.layout{margin-top:.45rem}
.graph .node{cursor:pointer}.graph .node.active>rect,.graph .node.active>polygon,.graph .node.active>path{stroke:#0d547a!important;stroke-width:3px!important}
.inspector,.footer{padding:15px}.footer{margin-top:14px}ul{padding-left:20px;margin:.45rem 0 .75rem}
@media(max-width:780px){.layout{grid-template-columns:1fr}}
@media print{.toolbar,.view-picker{display:none}.map-view[hidden]{display:block}.map-view+.map-view{break-before:page}.layout{display:block}.graph{max-height:none;overflow:visible}.graph svg{width:100%!important;max-height:7in!important}.inspector article[hidden]{display:block}.inspector article{break-inside:avoid;margin-top:12px}body{background:#fff!important;color:#1b3045!important}.panel,.graph{background:#fff!important;color:#1b3045!important}}
.theme-picker{display:inline-flex;align-items:center;gap:.4rem;font-size:.83rem;font-weight:650}.theme-picker select{margin:0;width:auto;font:inherit}.page-tools{display:flex;justify-content:flex-end}.page-tools label{margin-bottom:0}.page-tools{gap:.65rem}@media print{.page-tools,.theme-picker{display:none!important}}

:root{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
:root[data-theme=dark] body{background:#10202e;color:#e5effa}
:root[data-theme=dark] .panel{background:#1a3043;border-color:#476179}
:root[data-theme=dark] .toolbar{border-color:#476179}
:root[data-theme=dark] .kind,:root[data-theme=dark] .subtitle,:root[data-theme=dark] .gesture-help{color:#afc6d9}
:root[data-theme=dark] a{color:#9dd9f3}
:root[data-theme=dark] select,:root[data-theme=dark] button{background:#233e55;color:#e5effa;border-color:#658097}
:root[data-theme=dark] .graph{background:#16293a}
:root[data-theme=dark] .graph .flowchart-link{stroke:#98b4cc!important}
:root[data-theme=dark] .graph marker path{fill:#98b4cc!important;stroke:#98b4cc!important}
</style>
<main><div class="page-tools"><button id="print-map" type="button">Print / Save PDF</button><label class="theme-picker">Theme <select data-theme-picker><option value="light">Light</option><option value="dark">Dark</option></select></label></div><p class="kind">${labels[data.kind]}</p><h1>${escape(data.title)}</h1>
<p class="subtitle">${escape(data.subtitle)}</p><p class="summary">${escape(data.summary)}</p>
${maps.length > 1 ? `<div class="view-picker"><label for="map-view">Diagram section</label><select id="map-view">
${maps.map(({ viewTitle }, index) => `<option value="${index}">${escape(viewTitle)}</option>`).join('')}</select></div>` : ''}
${panels}
<section class="panel footer"><h2>Coverage</h2>${list(data.coverage)}
<h2>Sources</h2><ul>${links(data.sources)}</ul></section></main>
<script>
const themePicker = document.querySelector('[data-theme-picker]');
let initialTheme = 'light';
try {
  const savedTheme = localStorage.getItem('ai-workspace-theme');
  if (savedTheme === 'light' || savedTheme === 'dark') initialTheme = savedTheme;
} catch {}
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themePicker.value = theme;
  try { localStorage.setItem('ai-workspace-theme', theme); } catch {}
}
applyTheme(initialTheme);
themePicker.addEventListener('change', () => {
  applyTheme(themePicker.value);

});

document.getElementById('print-map').addEventListener('click', () => window.print());
const views = [...document.querySelectorAll('.map-view')];
document.getElementById('map-view')?.addEventListener('change', (event) => {
  views.forEach((view, index) => { view.hidden = index !== Number(event.target.value); });
});
function indexOf(node) { return node.id.match(/(?:^|-)flowchart-m(\\d+)-/)?.[1]; }
for (const view of views) {
  const picker = view.querySelector('.toolbar select');
  const graph = view.querySelector('.graph');
  const svg = graph.querySelector('svg');
  const nodes = [...svg.querySelectorAll('g.node')];
  function select(index) {
    picker.value = index;
    for (const item of view.querySelectorAll('.inspector article')) item.hidden = item.dataset.detail !== String(index);
    for (const node of nodes) node.classList.toggle('active', indexOf(node) === String(index));
  }
  picker.addEventListener('change', () => select(picker.value));
  for (const node of nodes) {
    const index = indexOf(node);
    if (index !== undefined) node.addEventListener('click', () => select(index));
  }
  let zoom = 1;
  function resizeDiagram() {
    if (view.hidden) return;
    const style = getComputedStyle(graph);
    const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
    const maxHeight = parseFloat(style.maxHeight) - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    const { width, height } = svg.viewBox.baseVal;
    const fitWidth = Math.min(graph.clientWidth - padding, maxHeight * width / height);
    if (fitWidth <= 0 || !Number.isFinite(fitWidth)) return;
    svg.style.maxHeight = 'none';
    svg.style.width = Math.floor(fitWidth * zoom) + 'px';
  }
  new ResizeObserver(resizeDiagram).observe(graph);
  resizeDiagram();
  function zoomAt(nextZoom, clientX, clientY) {
    const next = Math.max(0.6, Math.min(6, nextZoom));
    if (next === zoom) return;
    const before = svg.getBoundingClientRect();
    if (!before.width || !before.height) return;
    const x = Math.max(0, Math.min(1, (clientX - before.left) / before.width));
    const y = Math.max(0, Math.min(1, (clientY - before.top) / before.height));
    zoom = next;
    resizeDiagram();
    const after = svg.getBoundingClientRect();
    graph.scrollLeft += after.left - before.left + x * (after.width - before.width);
    graph.scrollTop += after.top - before.top + y * (after.height - before.height);
  }
  graph.addEventListener('wheel', (event) => {
    if (!event.deltaY) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? graph.clientHeight : 1;
    zoomAt(zoom * Math.exp(-event.deltaY * unit * 0.0018), event.clientX, event.clientY);
  }, { passive: false });

  let drag;
  let suppressClick = false;
  graph.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.pointerType === 'touch' || event.button !== 0 || drag) return;
    const bounds = graph.getBoundingClientRect();
    if (event.clientX >= bounds.left + graph.clientWidth || event.clientY >= bounds.top + graph.clientHeight) return;
    suppressClick = false;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY,
      left: graph.scrollLeft, top: graph.scrollTop };
  });
  graph.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!suppressClick && Math.hypot(dx, dy) < 5) return;
    if (!suppressClick) {
      suppressClick = true;
      graph.setPointerCapture(event.pointerId);
      graph.classList.add('is-panning');
    }
    graph.scrollLeft = drag.left - dx;
    graph.scrollTop = drag.top - dy;
  });
  function stopDrag(event) {
    if (drag?.id !== event.pointerId) return;
    drag = undefined;
    graph.classList.remove('is-panning');
  }
  window.addEventListener('pointerup', stopDrag);
  graph.addEventListener('pointercancel', stopDrag);
  graph.addEventListener('lostpointercapture', stopDrag);
  graph.addEventListener('click', (event) => {
    if (!suppressClick) return;
    suppressClick = false;
    event.stopPropagation();
  }, true);

  for (const button of view.querySelectorAll('[data-zoom]')) {
    button.addEventListener('click', () => {
      const action = button.dataset.zoom;
      if (action === 'fit') {
        zoom = 1;
        resizeDiagram();
        graph.scrollTo(0, 0);
        return;
      }
      const area = graph.getBoundingClientRect();
      zoomAt(zoom * (action === 'in' ? 1.25 : 0.8), area.left + area.width / 2, area.top + area.height / 2);
    });
  }
  select('0');
}
</script></html>`;
}

try {
  const input = resolve(process.argv[2] ?? 'map.json');
  const data = JSON.parse(await readFile(input, 'utf8'));
  const maps = [{ ...data, viewTitle: data.sections?.length ? 'Overview' : 'Diagram' },
    ...(data.sections ?? []).map(({ title, nodes, edges }) => ({ kind: data.kind, viewTitle: title, nodes, edges }))];
  const diagrams = await renderGraphs(maps.map(makeGraph));
  const output = join(dirname(input), basename(input, extname(input)) + '.html');
  await writeFile(output, makePage(data, maps, diagrams));
  console.log(pathToFileURL(output).href);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
