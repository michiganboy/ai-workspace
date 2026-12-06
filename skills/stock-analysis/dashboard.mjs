import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const html = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const link = (url, label) => {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:') throw new Error('Use HTTPS source links.');
  return `<a href="${html(parsed.href)}" target="_blank" rel="noopener noreferrer">${html(label)}</a>`;
};
const money = (amount, currency) => new Intl.NumberFormat('en-US', {
  style: 'currency', currency, maximumFractionDigits: 2,
}).format(amount);
const date = (iso) => new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', timeZone: 'UTC',
}).format(new Date(iso));
const stamp = (iso) => new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC',
}).format(new Date(iso)) + ' UTC';
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

function chart(history, currency, type) {
  const price = type === 'price';
  const title = price ? 'Price history' : 'Trading volume';
  if (history.length < 2) return `<section class="panel"><h2>${title}</h2><p>History unavailable.</p></section>`;

  const values = history.map((entry) => price ? entry.close : entry.volume);
  const min = price ? Math.floor(Math.min(...values) / 5) * 5 : 0;
  const max = price ? Math.max(min + 5, Math.ceil(Math.max(...values) / 5) * 5) : Math.max(1, ...values);
  const y = (value) => 100 * (max - value) / (max - min);
  const scale = Array.from({ length: 5 }, (_, index) => {
    const value = max - (max - min) * index / 4;
    return `<span>${price ? money(value, currency) : compact.format(value)}</span>`;
  }).join('');
  const marks = values.map((value, index) => {
    const x = 100 * (index + 0.5) / values.length;
    const point = `${date(history[index].date)} · ${price ? money(value, currency) : compact.format(value) + ' shares'}`;
    return price
      ? `<span class="point" title="${html(point)}" style="left:${x}%;top:${y(value)}%"></span>`
      : `<span class="bar" title="${html(point)}" style="left:${x}%;height:${100 - y(value)}%;width:${65 / values.length}%"></span>`;
  }).join('');

  // An SVG polyline keeps the chart sharp in both the browser and PDF export.
  const trace = price ? `<svg viewBox="0 0 100 ${max - min}" preserveAspectRatio="none" aria-hidden="true">
    <polyline points="${values.map((value, index) => `${100 * (index + 0.5) / values.length},${max - value}`).join(' ')}" />
    </svg>` : '';
  const rows = history.map((entry, index) => `<tr><td>${html(entry.date)}</td><td>${price
    ? money(values[index], currency) : compact.format(values[index])}</td></tr>`).join('');
  return `<section class="panel chart"><h2>${title}</h2>
    <div class="chart-layout" aria-hidden="true"><div class="scale">${scale}</div>
    <div><div class="plot">${trace}${marks}</div><div class="dates"><span>${date(history[0].date)}</span>
    <span>${date(history.at(-1).date)}</span></div></div></div>
    <details><summary>View chart data</summary><table><thead><tr><th>Date</th><th>${price ? 'Close' : 'Shares'}</th></tr></thead><tbody>${rows}</tbody></table></details>
    </section>`;
}

export function render(data) {
  const { symbol, company, horizon, summary, quotes, history, historyLabel, historyUrl, metrics, sections, scenarios, sources } = data;
  if (!quotes.length || quotes[0].symbol !== symbol) throw new Error('Put the subject quote first.');
  if (quotes.some((quote) => !Number.isFinite(quote.price) || quote.price <= 0 || !Number.isFinite(quote.changePercent))) {
    throw new Error('Each quote needs a positive price and numeric percent change.');
  }
  if (history.some((row, index) => !/^\d{4}-\d{2}-\d{2}$/.test(row.date)
    || (index && row.date <= history[index - 1].date)
    || !Number.isFinite(row.close) || row.close <= 0 || !Number.isFinite(row.volume) || row.volume < 0)) {
    throw new Error('History must have ascending dates, positive closes, and nonnegative volumes.');
  }

  const ticker = quotes.map(({ symbol, price, currency, changePercent, asOf, session, url }) => {
    const change = `${changePercent > 0 ? '+' : ''}${changePercent.toFixed(2)}%`;
    const direction = changePercent < 0 ? 'down' : changePercent > 0 ? 'up' : '';
    return `<div class="quote"><div>${link(url, symbol)} <b>${money(price, currency)}</b>
      <span class="${direction}">${change}</span></div><small>${html(session)} · ${stamp(asOf)}</small></div>`;
  }).join('');
  return `<!doctype html><html lang="en" data-theme="dark"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${html(symbol)} stock analysis</title>
<style>
:root{color-scheme:dark;--bg:#0d1420;--panel:#141f30;--border:#2b3950;--muted:#a8b9ce;--ink:#eef5ff;--accent:#69dec9}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 system-ui,sans-serif}
a{color:var(--accent)}.ticker{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:stretch;background:#101a29;border-bottom:1px solid var(--border)}
.ticker-window{overflow:hidden}.ticker-track{display:flex;width:max-content;min-width:200%;animation:ticker-scroll 30s linear infinite}
.ticker-group{display:flex;flex:1 0 auto;justify-content:space-around;min-width:50%}
.ticker-window:hover .ticker-track,.ticker-window:focus-within .ticker-track{animation-play-state:paused}
.ticker-toggle{position:absolute;right:8px;top:8px;width:1px;height:1px;opacity:0}
.ticker-control{display:grid;place-items:center;padding:0 12px;border-left:1px solid var(--border);cursor:pointer;color:var(--accent);font-size:12px;white-space:nowrap}
.ticker-toggle:focus-visible~.ticker-control{outline:2px solid var(--accent);outline-offset:-4px}
.ticker-toggle:checked~.ticker-window .ticker-track{animation-play-state:paused}
.ticker-toggle:checked~.ticker-control .pause,.ticker-toggle:not(:checked)~.ticker-control .resume{display:none}
@keyframes ticker-scroll{to{transform:translateX(-50%)}}
@media(prefers-reduced-motion:reduce){.ticker-window{overflow-x:auto}.ticker-track{animation:none;min-width:100%}.ticker-group[aria-hidden],.ticker-control,.ticker-toggle{display:none}}
.quote{padding:12px 18px;white-space:nowrap;border-right:1px solid var(--border);font-variant-numeric:tabular-nums}
.quote a{font-weight:750;text-decoration:none}.quote b{padding:0 8px}.quote small,.muted{color:var(--muted)}.up{color:var(--accent)}.down{color:#ff9d9e}
main{max-width:1240px;margin:auto;padding:28px 20px 52px}h1,h2,h3,p{margin:0}h1{font-size:clamp(2rem,5vw,3.4rem);line-height:1.07;letter-spacing:-.045em}
h2{font-size:1.1rem}h3{font-size:1rem}p+p{margin-top:.75rem}.meta{font-size:.85rem;color:var(--muted);margin:8px 0 13px}.intro{max-width:80ch}
.metrics,.scenarios,.discussion,.charts{display:grid;gap:14px;margin-top:16px}
.metrics{grid-template-columns:repeat(auto-fit,minmax(160px,1fr))}.scenarios,.discussion{grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))}
.charts{grid-template-columns:1.65fr 1fr}.panel{background:var(--panel);border:1px solid var(--border);border-radius:12px;padding:16px;min-width:0}
.metric strong{display:block;font-size:1.5rem;color:var(--accent);line-height:1.25;margin:5px 0}.metric small{color:var(--muted)}
.chart-layout{display:grid;grid-template-columns:max-content 1fr;gap:10px;margin-top:14px}.scale{height:170px;display:flex;flex-direction:column;justify-content:space-between;color:var(--muted);font-size:11px}
.plot{position:relative;height:170px;border-top:1px solid var(--border);border-bottom:1px solid var(--border);background:repeating-linear-gradient(to bottom,var(--border) 0 1px,transparent 1px 25%)}
.plot svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.plot polyline{fill:none;stroke:var(--accent);stroke-width:2.5;vector-effect:non-scaling-stroke}
.point,.bar{position:absolute;background:var(--accent)}.point{width:6px;height:6px;border-radius:50%;transform:translate(-50%,-50%)}.bar{bottom:0;transform:translateX(-50%);border-radius:3px 3px 0 0;background:#648beb}
.dates{display:flex;justify-content:space-between;color:var(--muted);font-size:11px;margin-top:5px}details{margin-top:8px}summary{cursor:pointer;font-size:.78rem;color:var(--muted)}
table{border-collapse:collapse;margin-top:8px;width:100%}th,td{text-align:left;border-bottom:1px solid var(--border);padding:4px}.chart-source,footer{margin-top:10px;color:var(--muted);font-size:.81rem}
.scenario-title,footer h2{margin-top:18px}.panel h2+p,.panel h3+p{margin-top:6px}
@media(max-width:700px){.charts{grid-template-columns:1fr}.quote{padding:10px 12px}}
@media print{.panel{break-inside:avoid}.ticker-track{animation:none;min-width:100%;width:auto}.ticker-group{flex-wrap:wrap}.ticker-group[aria-hidden],.ticker-control,.ticker-toggle{display:none}}

:root[data-theme=light]{color-scheme:light;--bg:#eef4f8;--panel:#fff;--border:#c7d8e6;--muted:#4b647c;--ink:#20374c;--accent:#126f61}
:root[data-theme=light] .ticker{background:#e3eef6}
:root[data-theme=light] .down{color:#a02937}
.report-tools{display:flex;justify-content:flex-end;gap:.6rem}.report-tools button{font:inherit;background:var(--panel);color:var(--ink);border:1px solid var(--border);border-radius:5px;padding:.25rem .45rem;cursor:pointer}.theme-picker{display:inline-flex;gap:.4rem;align-items:center;font-size:.8rem;font-weight:650}
.theme-picker select{font:inherit;color:inherit;background:var(--panel);border:1px solid var(--border);border-radius:5px;padding:.25rem .4rem}
:root[data-embedded] .report-tools{display:none}
@media print{.report-tools{display:none}:root{color-scheme:light;--bg:#fff;--panel:#fff;--ink:#20374c;--border:#bfcfdd;--muted:#4b647c;--accent:#126f61}.ticker{background:#edf4fa}.down{color:#a02937}}
</style>
<header class="ticker" aria-label="Stock ticker snapshot">
<input class="ticker-toggle" type="checkbox" id="ticker-pause" aria-label="Pause ticker">
<div class="ticker-window"><div class="ticker-track">
<div class="ticker-group">${ticker}</div>
<div class="ticker-group" aria-hidden="true" inert>${ticker}</div>
</div></div>
<label class="ticker-control" for="ticker-pause"><span class="pause">Pause ticker</span><span class="resume">Resume ticker</span></label>
</header>
<main>
<div class="report-tools"><button type="button" id="print-stock">Print / Save PDF</button><label class="theme-picker">Theme <select id="theme"><option value="light">Light</option><option value="dark" selected>Dark</option></select></label></div>
<h1>${html(company)} <span class="muted">(${html(symbol)})</span></h1>
<p class="meta">Stock analysis · ${html(horizon)} · Quote snapshot</p>
<p class="intro">${html(summary)}</p>
<div class="metrics">${metrics.map(({ label, value, detail }) => `<section class="panel metric"><h2>${html(label)}</h2><strong>${html(value)}</strong><small>${html(detail)}</small></section>`).join('')}</div>
<div class="charts">${chart(history, quotes[0].currency, 'price')}${chart(history, quotes[0].currency, 'volume')}</div>
<p class="chart-source">${html(historyLabel)} · ${link(historyUrl, 'Historical data')}</p>
<div class="discussion">${sections.map(({ title, paragraphs }) => `<section class="panel"><h2>${html(title)}</h2>${paragraphs.map((paragraph) => `<p>${html(paragraph)}</p>`).join('')}</section>`).join('')}</div>
<h2 class="scenario-title">Trading scenarios</h2>
<div class="scenarios">${scenarios.map(({ name, thesis, trigger }) => `<section class="panel"><h3>${html(name)}</h3><p>${html(thesis)}</p><p class="muted">${html(trigger)}</p></section>`).join('')}</div>
<footer><h2>Sources</h2><ul>${sources.map(({ label, url }) => `<li>${link(url, label)}</li>`).join('')}</ul></footer>
</main><script>
const theme = document.getElementById('theme');
document.getElementById('print-stock').addEventListener('click', () => window.print());
if (document.documentElement.hasAttribute('data-autoprint')) {
  window.addEventListener('load', () => window.print());
}
function setTheme(value) {
  document.documentElement.dataset.theme = value;
  theme.value = value;
}
try {
  const saved = localStorage.getItem('ai-workspace-theme');
  if (!document.documentElement.hasAttribute('data-autoprint') && (saved === 'light' || saved === 'dark')) setTheme(saved);
} catch {}
theme.addEventListener('change', () => {
  setTheme(theme.value);
  try { localStorage.setItem('ai-workspace-theme', theme.value); } catch {}
});
</script></html>`;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) try {
  const input = resolve(process.argv[2] ?? 'analysis.json');
  const output = join(dirname(input), 'stock-report.html');
  await writeFile(output, render(JSON.parse(await readFile(input, 'utf8'))));
  console.log(pathToFileURL(output).href);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
