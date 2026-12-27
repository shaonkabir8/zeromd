// zeromd Studio local server
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { mime, siteFiles } from '../scripts/site-files.mjs';

const value = process.env.PORT ?? '8090';
if (!/^\d{1,5}$/.test(value) || Number(value) < 1 || Number(value) > 65535) {
  console.error('PORT must be between 1 and 65535.');
  process.exit(2);
}
const port = Number(value);
const host = '127.0.0.1';
const files = await siteFiles();
const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const reply = (status, data, type = 'text/plain') => {
    res.writeHead(status, { 'Content-Type': type + '; charset=utf-8' });
    res.end(req.method === 'HEAD' ? undefined : data);
  };
  let path;
  try { path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { return reply(400, 'Bad request'); }
  if (path === '/web') { res.writeHead(302, { Location: './web/' }).end(); return; }
  if (path === '/' || path === '/web/') path += 'index.html';
  const source = files.get(path.slice(1));
  if (!source) return reply(404, 'Not found');
  try { return reply(200, await readFile(source), mime[path.split('.').pop()]); }
  catch (e) { return reply(e.code === 'ENOENT' ? 404 : 500, 'Unable to read site file'); }
});
server.on('error', (error) => {
  console.error(error.code === 'EADDRINUSE' ? 'Port ' + port + ' is in use. Pick another PORT.' : error.message);
  process.exitCode = 1;
});
server.listen(port, host, () => {
  console.log('zeromd Studio: http://' + host + ':' + port + '/web/');
  console.log('Site homepage: http://' + host + ':' + port + '/');
  console.log('Refresh after editing. Ctrl+C stops the server.');
});
