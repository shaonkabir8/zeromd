import { copyFile, lstat, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { root, siteFiles } from './site-files.mjs';

const parent = join(root, '.zeromd-pages');
const output = join(parent, 'site');
const marker = join(parent, '.generated-by-zeromd');
try {
  await mkdir(parent);
  await writeFile(marker, 'zeromd Pages output\n', { flag: 'wx' });
} catch (e) {
  if (e.code !== 'EEXIST') throw e;
  if (!(await lstat(parent)).isDirectory() || !(await lstat(marker)).isFile() || (await readFile(marker, 'utf8')) !== 'zeromd Pages output\n') {
    throw new Error('Refusing to use an unmanaged Pages output directory.');
  }
}
const stage = await mkdtemp(join(parent, '.stage-'));
try {
  for (const [name, source] of await siteFiles()) {
    const target = join(stage, name);
    await mkdir(dirname(target), { recursive: true });
    await copyFile(source, target);
  }
  const cname = join(root, 'site', 'CNAME');
  if (!(await lstat(cname)).isFile()) throw new Error('site/CNAME must be a regular file.');
  const domain = (await readFile(cname, 'utf8')).trim();
  if (domain !== 'zeromd.js.org') throw new Error('Unexpected Pages domain: ' + domain);
  await writeFile(join(stage, 'CNAME'), domain + '\n');
  await writeFile(join(stage, '.nojekyll'), '');
  await rm(output, { recursive: true, force: true });
  await rename(stage, output);
  console.log('Pages site ready: .zeromd-pages/site/');
} finally {
  await rm(stage, { recursive: true, force: true });
}
