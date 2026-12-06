import { access, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const date = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' });

async function main() {
  const input = resolve(process.argv[2] ?? 'menu.json');
  const { weekOf, meals } = JSON.parse(await readFile(input, 'utf8'));
  if (!Array.isArray(meals) || !meals.length) throw new Error('The menu needs at least one meal.');
  const selection = process.argv[3]
    ? JSON.parse(await readFile(resolve(process.argv[3]), 'utf8')) : undefined;
  if (selection && (!Array.isArray(selection.items) || selection.items.length !== meals.length
    || selection.items.some((list) => !Array.isArray(list) || list.some((value) => typeof value !== 'string')))) {
    throw new Error('The shopping selection needs one ingredient list for each menu meal, in menu order.');
  }

  const cards = await Promise.all(meals.map(async ({ title, slot, photo, ingredients, date: day }, index) => {
    if (typeof title !== 'string' || typeof slot !== 'string'
        || typeof photo !== 'string' || !/^photos\/[a-z0-9][a-z0-9._-]*\.(avif|jpe?g|png|webp)$/i.test(photo)
        || !Array.isArray(ingredients)) throw new Error('Each meal needs a title, slot, ingredients, and local photo.');
    await access(join(dirname(input), photo));
    const items = selection?.items[index] ?? ingredients;
    return `<article><header><img src="${escape(photo)}" alt=""><div><p>${escape(date.format(new Date(day)))} · ${escape(slot)}</p>
      <h2>${escape(title)}</h2></div></header>
      ${items.length ? `<ul>${items.map((item) => `<li><label><input type="checkbox"><span>${escape(item)}</span></label></li>`).join('')}</ul>` : '<p class="empty">No ingredients to buy for this meal.</p>'}
      </article>`;
  }));

  const output = join(dirname(input), 'shopping-list.html');
  await writeFile(output, `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Shopping list · Week of ${escape(weekOf)}</title>
<style>
:root{color-scheme:light;--paper:#f5f3eb;--ink:#27352b;--card:#fffef9;--muted:#456350;--line:#d7ddce}
:root[data-theme=dark]{color-scheme:dark;--paper:#19231e;--ink:#edf2e8;--card:#25362b;--muted:#b1d7ad;--line:#496151}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:15px/1.45 system-ui,sans-serif}
main{max-width:1290px;padding:32px 20px 48px;margin:auto}h1,h2,p{margin:0}h1,h2{font-family:Georgia,serif}h1{font-size:clamp(2.2rem,5vw,4rem);line-height:1.1;letter-spacing:-.04em}h2{font-size:1.13rem}
.toolbar{display:flex;gap:10px;align-items:center;justify-content:flex-end;margin-bottom:8px}
button,select{font:inherit;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:6px;padding:5px 9px}button{cursor:pointer}
.range,header p{color:var(--muted);font-weight:650}.range{margin:7px 0 15px}.budget{margin:0 0 15px}
.meals{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:14px;align-items:start}
article{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px;break-inside:avoid}
header{display:grid;grid-template-columns:74px 1fr;gap:10px;align-items:center}header img{width:74px;height:62px;object-fit:cover;border-radius:6px}
header p{font-size:.77rem;margin-bottom:2px}ul{list-style:none;padding:0;margin:10px 0 0}.empty{margin-top:10px}
li label{display:flex;gap:8px;align-items:baseline;padding:3px 0;cursor:pointer}input[type=checkbox]{accent-color:#477755}
input:checked+span{text-decoration:line-through;color:var(--muted)}
@media print{:root,:root[data-theme=dark]{color-scheme:light;--paper:white;--ink:#27352b;--card:white;--muted:#456350;--line:#d7ddce}
main{padding:0}.toolbar{display:none}.meals{grid-template-columns:repeat(2,minmax(0,1fr))}article{break-inside:avoid}}
</style>
<main><div class="toolbar"><label>Theme <select id="theme"><option value="light">Light</option><option value="dark">Dark</option></select></label>
<button id="print" type="button">Print / Save PDF</button></div>
<h1>Shopping list</h1><p class="range">Week of ${escape(date.format(new Date(weekOf)))}</p>
${typeof selection?.budgetSummary === 'string' ? `<p class="budget">${escape(selection.budgetSummary)}</p>` : ''}
<div class="meals">${cards.join('')}</div></main>
<script>
const theme = document.getElementById('theme');
function apply(value) { document.documentElement.dataset.theme = value; theme.value = value; }
try {
  const saved = localStorage.getItem('ai-workspace-theme');
  if (saved === 'light' || saved === 'dark') apply(saved);
} catch {}
theme.addEventListener('change', () => {
  apply(theme.value);
  try { localStorage.setItem('ai-workspace-theme', theme.value); } catch {}
});
document.getElementById('print').addEventListener('click', () => window.print());
</script></html>`);
  console.log(pathToFileURL(output).href);
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; });
