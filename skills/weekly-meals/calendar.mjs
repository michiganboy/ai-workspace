import { access, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, isAbsolute, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const escape = (value) => value.replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const format = new Intl.DateTimeFormat('en-US', {
  weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC',
});
const isText = (value) => typeof value === 'string' && Boolean(value.trim());

export async function renderCalendar(input) {
  const { weekOf, meals } = JSON.parse(await readFile(input, 'utf8'));
  const start = new Date(`${weekOf}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(weekOf) || !Number.isFinite(+start)
      || start.toISOString().slice(0, 10) !== weekOf || start.getUTCDay() !== 1
      || !Array.isArray(meals) || !meals.length) {
    throw new Error('Provide a Monday weekOf date and at least one meal.');
  }

  const days = Array.from({ length: 7 }, (_, offset) => {
    const date = new Date(+start + offset * 86400000);
    return { date: date.toISOString().slice(0, 10), label: format.format(date), cards: [] };
  });
  for (const meal of meals) {
    const { date, slot, title, photo, ingredients, instructions } = meal;
    const day = days.find((entry) => entry.date === date);
    if (!day || ![slot, title, photo].every(isText) || isAbsolute(photo)
        || !/^photos\/[a-z0-9][a-z0-9._-]*\.(avif|jpe?g|png|webp)$/i.test(photo)
        || !Array.isArray(ingredients) || !ingredients.length || !ingredients.every(isText)
        || !Array.isArray(instructions) || !instructions.length || !instructions.every(isText)) {
      throw new Error(`Invalid meal entry for ${date ?? 'unknown date'}. Check its fields and photo path.`);
    }
    await access(resolve(dirname(input), photo));
    day.cards.push(`<article>
      <button type="button" class="meal" aria-haspopup="dialog" aria-label="Open recipe for ${escape(title)}">
        <img src="${escape(photo)}" alt="">
        <span class="meal-label"><span class="slot">${escape(slot)}</span>
        <span class="meal-title">${escape(title)}</span><span class="view-recipe">View recipe →</span></span>
      </button>
      <div class="recipe" data-title="${escape(title)}">
        <h4>Ingredients</h4><ul>${ingredients.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>
        <h4>Instructions</h4><ol>${instructions.map((step) => `<li>${escape(step)}</li>`).join('')}</ol>
      </div></article>`);
  }

  const title = `Weekly menu · ${format.format(start)}`;
  return `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
<style>
:root { color-scheme: light; --ink: #27352b; --paper: #f5f3eb; --line: #d7ddce; --accent: #315c44; }
* { box-sizing: border-box; }
body { margin: 0; color: var(--ink); background: var(--paper); font: 1rem/1.5 system-ui, sans-serif; }
main { max-width: 85rem; margin: auto; padding: 2.5rem clamp(1rem, 4vw, 4rem) 3rem; }
h1, h2, h3, h4 { margin: 0; line-height: 1.2; }
h1, h2, h3 { font-family: Georgia, serif; }
h1 { font-size: clamp(2.35rem, 5vw, 4.2rem); letter-spacing: -.045em; }
.range { color: var(--accent); margin: .35rem 0 1.8rem; font-weight: 650; }
.week { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1.1rem; align-items: start; }
.day { border-top: 2px solid #77947a; padding-top: .6rem; }
.day h2 { font-size: 1.25rem; }
.day > p { color: #576659; }
article { margin: .65rem 0 0; background: #fffef9; border: 1px solid var(--line); border-radius: .7rem; overflow: hidden; }
.meal { appearance: none; border: 0; display: block; width: 100%; background: transparent; padding: 0; text-align: left; color: inherit; font: inherit; cursor: pointer; }
.meal:focus-visible { outline: 3px solid var(--accent); outline-offset: -4px; }
.meal:hover .view-recipe { text-decoration: underline; }
.meal img { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; display: block; }
.meal-label { display: block; padding: .85rem .9rem .9rem; }
.slot, .view-recipe { display: block; font-size: .8rem; color: var(--accent); font-weight: 650; }
.meal-title { display: block; margin: .18rem 0 .45rem; font: 700 1.15rem/1.25 Georgia, serif; }
.day .recipe { display: none; }
dialog { width: min(43rem, calc(100vw - 2rem)); max-height: calc(100dvh - 2rem); border: 1px solid var(--line); border-radius: .95rem; padding: 0; background: #fffef9; color: var(--ink); }
dialog::backdrop { background: #202d27b5; }
.dialog-top { position: relative; }
.dialog-top img { width: 100%; max-height: 16rem; object-fit: cover; display: block; }
.close { position: absolute; right: .8rem; top: .8rem; border: 1px solid var(--line); border-radius: .45rem; padding: .45rem .75rem; background: #fffef9; color: var(--ink); cursor: pointer; font: inherit; }
.dialog-body { padding: 1rem clamp(1rem, 5vw, 2rem) 1.65rem; }
.dialog-body h3 { font-size: clamp(1.7rem, 4vw, 2.45rem); }
h4 { margin-top: .9rem; }
ul, ol { padding-left: 1.4rem; margin: .35rem 0 0; }
li + li { margin-top: .3rem; }
@media (max-width: 900px) { .week { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 650px) { .week { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 380px) { .week { grid-template-columns: 1fr; } }
@media print {
  body { background: white; font-size: 10pt; }
  main { padding: 0; }
  .week { display: block; }
  .day { margin-bottom: 1rem; }
  .day h2, h3, h4 { break-after: avoid; }
  article { break-inside: avoid; }
  .meal img { max-height: 1.6in; }
  .day .recipe { display: block; padding: 0 .9rem .9rem; }
  .view-recipe, dialog { display: none; }
}
</style>
<main><h1>Weekly menu</h1><p class="range">${escape(days[0].label)} – ${escape(days.at(-1).label)}</p><div class="week">
${days.map(({ date, label, cards }) => `<section class="day"><h2><time datetime="${date}">${escape(label)}</time></h2>
${cards.length ? cards.join('\n') : '<p>No meals planned.</p>'}</section>`).join('\n')}
</div></main>
<dialog aria-labelledby="recipe-title">
<div class="dialog-top"><img alt=""><form method="dialog"><button class="close">Close recipe</button></form></div>
<div class="dialog-body"><h3 id="recipe-title"></h3><div class="recipe-content"></div></div>
</dialog>
<script>
const dialog = document.querySelector('dialog');
const dialogPhoto = dialog.querySelector('img');
const title = dialog.querySelector('h3');
const content = dialog.querySelector('.recipe-content');
for (const button of document.querySelectorAll('.meal')) {
  button.addEventListener('click', () => {
    const recipe = button.nextElementSibling;
    const photo = button.querySelector('img');
    dialogPhoto.src = photo.src;
    dialogPhoto.alt = recipe.dataset.title;
    title.textContent = recipe.dataset.title;
    content.replaceChildren(...Array.from(recipe.children, (element) => element.cloneNode(true)));
    dialog.showModal();
  });
}
</script></html>`;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const input = resolve(process.argv[2] ?? 'menu.json');
    if (extname(input) !== '.json') throw new Error('Provide a menu.json file.');
    const output = fileURLToPath(new URL('calendar.html', pathToFileURL(input)));
    await writeFile(output, await renderCalendar(input));
    console.log(pathToFileURL(output).href);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
