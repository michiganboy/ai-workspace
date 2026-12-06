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
    day.cards.push(`<article><img src="${escape(photo)}" alt="${escape(title)}">
      <div class="recipe"><p class="slot">${escape(slot)}</p><h3>${escape(title)}</h3>
      <h4>Ingredients</h4><ul>${ingredients.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>
      <h4>Instructions</h4><ol>${instructions.map((step) => `<li>${escape(step)}</li>`).join('')}</ol>
      </div></article>`);
  }

  const title = `Weekly menu · ${format.format(start)}`;
  return `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
<style>
* { box-sizing: border-box; }
body { margin: 0; color: #25362b; background: #f4f3eb; font: 1rem/1.5 system-ui, sans-serif; }
main { max-width: 90rem; margin: auto; padding: 2rem clamp(1rem, 4vw, 4rem); }
h1, h2, h3, h4 { margin: 0; line-height: 1.2; }
h1, h2, h3 { font-family: Georgia, serif; }
h1 { font-size: clamp(2rem, 5vw, 3.5rem); margin-bottom: 1.5rem; }
.week { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 21rem), 1fr)); gap: 1.25rem; align-items: start; }
.day { border-top: .2rem solid #557451; padding-top: .65rem; }
.day > p { color: #4e604f; }
article { margin: .75rem 0; background: white; border: 1px solid #d3dbc9; border-radius: .6rem; overflow: hidden; }
article img { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; display: block; }
.recipe { padding: 1rem; }
.slot { color: #496448; font-weight: 700; margin: 0 0 .25rem; }
h4 { margin-top: .9rem; }
ul, ol { padding-left: 1.4rem; margin: .35rem 0 0; }
@media print {
  body { background: white; font-size: 10pt; }
  main { padding: 0; }
  .week { display: block; }
  .day { margin-bottom: 1rem; }
  .day h2, h3, h4 { break-after: avoid; }
  article { break-inside: avoid; }
  article img { max-height: 1.6in; }
}
</style>
<main><h1>${escape(title)}</h1><div class="week">
${days.map(({ date, label, cards }) => `<section class="day"><h2><time datetime="${date}">${escape(label)}</time></h2>
${cards.length ? cards.join('\n') : '<p>No meals planned.</p>'}</section>`).join('\n')}
</div></main></html>`;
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
