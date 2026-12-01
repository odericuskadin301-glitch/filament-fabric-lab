/**
 * 本地开发服务器：直接以 src/ 为站点根目录，修改文件后浏览器自动刷新。
 * 不经过构建，因此刷新速度快；需要验证最终单文件效果时使用 npm run build && npm run preview。
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const serveDist = process.argv.includes('--dist');
const baseDir = serveDist ? path.join(root, 'dist') : path.join(root, 'src');
const watchDir = path.join(root, 'src');
const portFlag = process.argv.indexOf('--port');
const port = portFlag > -1 ? Number(process.argv[portFlag + 1]) : 5173;

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
};

const reloadClient = `
<script>
(() => {
  const source = new EventSource('/__reload');
  source.addEventListener('change', () => location.reload());
  source.addEventListener('error', () => setTimeout(() => location.reload(), 1500));
})();
</script>`;

const reloadClients = new Set();
let pending = null;

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);

  if (urlPath === '/__reload') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    res.write('retry: 2000\n\n');
    reloadClients.add(res);
    req.on('close', () => reloadClients.delete(res));
    return;
  }

  const target = path.join(baseDir, urlPath === '/' ? 'index.html' : urlPath);
  if (!target.startsWith(baseDir) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found');
    return;
  }

  const ext = path.extname(target).toLowerCase();
  let body = fs.readFileSync(target);
  if (ext === '.html' && !serveDist) body = Buffer.from(body.toString('utf8').replace('</body>', `${reloadClient}</body>`));
  res.writeHead(200, { 'Content-Type': mime[ext] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(body);
});

fs.watch(watchDir, { recursive: true }, (_event, file) => {
  if (!file || file.endsWith('~')) return;
  clearTimeout(pending);
  pending = setTimeout(() => {
    for (const client of reloadClients) client.write('event: change\ndata: reload\n\n');
    console.log('↻ 变更已推送:', file);
  }, 120);
});

server.listen(port, () => {
  console.log(`本地预览: http://localhost:${port}/  (${serveDist ? 'dist 构建产物' : 'src 源码'})`);
});
