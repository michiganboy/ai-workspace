import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const projects = fileURLToPath(new URL('../projects/', import.meta.url));
const localToolFolders = new Set(['salesforce-queries', 'salesforce-log-investigations']);
const slugPattern = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

async function main(args) {
  if (args.length === 0 || (args.length === 1 && args[0] === 'list')) {
    const entries = await readdir(projects, { withFileTypes: true });
    const names = entries
      .filter((entry) => entry.isDirectory() && slugPattern.test(entry.name) && !localToolFolders.has(entry.name))
      .map((entry) => entry.name)
      .sort();
    console.log(names.length ? names.join('\n') : 'No projects yet.');
    return;
  }

  const [command, slug] = args;
  if (args.length !== 2 || command !== 'new' || !slugPattern.test(slug ?? '') || localToolFolders.has(slug)) {
    throw new Error('Use projects.mjs list or projects.mjs new <lowercase-project-slug>.');
  }

  const filenames = ['PLAN.md', 'PROGRESS.md'];
  const templates = await Promise.all(filenames.map((filename) =>
    readFile(new URL(`../directives/templates/${filename}`, import.meta.url), 'utf8'),
  ));
  const directory = join(projects, slug);
  try {
    await mkdir(directory);
  } catch (error) {
    if (error.code === 'EEXIST') {
      throw new Error(`Project already exists: ${slug}. Open it to continue.`);
    }
    throw error;
  }

  await Promise.all(filenames.map((filename, index) =>
    writeFile(join(directory, filename), templates[index], { flag: 'wx' }),
  ));
  console.log(`Created projects/${slug}/ with a draft plan and progress log.`);
}

main(process.argv.slice(2)).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
