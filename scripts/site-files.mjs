import { lstat, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const mime = { html: 'text/html', css: 'text/css', js: 'text/javascript' };
const pages = ['index', 'viewer', 'cheatsheet', 'examples', 'tool', 'ast-inspector', 'js-embed'];
const assets = ['styles.css', 'ui.js', 'highlight.js', 'editor.js', 'preview.js'];

export async function siteFiles() {
  const result = new Map();
  async function add(route, ...parts) {
    let source = root;
    for (const [i, part] of parts.entries()) {
      source = join(source, part);
      const st = await lstat(source);
      if (!(i === parts.length - 1 ? st.isFile() : st.isDirectory())) throw new Error('Not a regular site file: ' + source);
    }
    result.set(route, source);
  }
  async function collectSource(parts) {
    const path = join(root, ...parts);
    if (!(await lstat(path)).isDirectory()) throw new Error('Not a regular site directory: ' + path);
    for (const item of await readdir(path, { withFileTypes: true })) {
      if (!/^[\w.-]+$/.test(item.name) || item.name.startsWith('.')) continue;
      const child = [...parts, item.name];
      if (item.isDirectory()) await collectSource(child);
      else if (item.name.endsWith('.js')) await add(child.join('/'), ...child);
    }
  }
  await add('index.html', 'site', 'index.html');
  for (const page of pages) await add('web/' + page + '.html', 'web', page + '.html');
  for (const asset of assets) await add('web/assets/' + asset, 'web', 'assets', asset);
  await collectSource(['src']);
  if (!result.has('src/index.js') || !result.has('src/runtime/md-render.zero.js')) throw new Error('Missing public JavaScript entry points.');
  return result;
}
