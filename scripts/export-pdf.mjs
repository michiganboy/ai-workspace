import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import MarkdownIt from 'markdown-it';
import { chromium } from 'playwright';

const workspace = fileURLToPath(new URL('../projects/', import.meta.url));
const inside = (parent, target) => {
  const path = relative(parent, target);
  return path !== '..' && !path.startsWith(`..${process.platform === 'win32' ? '\\' : '/'}`) && !isAbsolute(path);
};

async function exportPdf(args) {
  const input = resolve(args[0] ?? '.');
  const extension = extname(input).toLowerCase();
  if (args.length !== 1 || !['.md', '.markdown', '.html'].includes(extension) || !inside(workspace, input)) {
    throw new Error('Usage: npm run pdf -- projects/<slug>/<document.md|calendar.html>');
  }

  const output = input.slice(0, -extension.length) + '.pdf';
  const scratch = await mkdtemp(join(tmpdir(), 'ai-workspace-pdf-'));
  let browser;
  try {
    let htmlFile = input;
    if (extension !== '.html') {
      const markdown = new MarkdownIt();
      const base = pathToFileURL(dirname(input) + '/').href;
      const content = markdown.render(await readFile(input, 'utf8'));
      htmlFile = join(scratch, 'document.html');
      await writeFile(htmlFile, `<!doctype html><html lang="en"><meta charset="utf-8">
        <base href="${base}"><style>
        body { color: #17221d; font: 11pt/1.55 system-ui, sans-serif; overflow-wrap: anywhere; }
        img { max-width: 100%; max-height: 8in; object-fit: contain; }
        pre { white-space: pre-wrap; background: #f1f3f2; padding: .75em; }
        table { border-collapse: collapse; } th, td { border: 1px solid #bbb; padding: .35em .55em; }
        h1, h2, h3, h4 { break-after: avoid; }
        </style><main>${content}</main></html>`);
    }

    browser = await chromium.launch();
    const page = await browser.newPage({ javaScriptEnabled: false });
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.protocol === 'file:' && (url.href === pathToFileURL(htmlFile).href
          || inside(dirname(input), fileURLToPath(url)))) {
        return route.continue();
      }
      return route.abort();
    });
    await page.goto(pathToFileURL(htmlFile).href, { waitUntil: 'load' });
    const brokenImages = await page.locator('img[src]').evaluateAll((images) =>
      images.filter((image) => !image.complete || image.naturalWidth === 0).length,
    );
    if (brokenImages) throw new Error('Some images could not load. Save the images beside the document or in a local subfolder.');
    await page.pdf({ path: output, format: 'Letter', printBackground: true,
      margin: { top: '0.55in', right: '0.6in', bottom: '0.55in', left: '0.6in' } });
    console.log(output);
  } finally {
    await browser?.close();
    await rm(scratch, { recursive: true, force: true });
  }
}

exportPdf(process.argv.slice(2)).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
