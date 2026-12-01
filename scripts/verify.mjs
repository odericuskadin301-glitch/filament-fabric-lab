/**
 * 产物校验：确认 dist/index.html 是自包含的单文件，并且关键结构没有在重构中丢失。
 * 在 CI 与 npm run check 中执行。
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const distFile = path.join(root, 'dist', 'index.html');
const rootFile = path.join(root, 'index.html');

const failures = [];
const check = (ok, message) => {
  if (ok) console.log(`✓ ${message}`);
  else failures.push(message);
};

check(fs.existsSync(distFile), 'dist/index.html 已生成');
if (!fs.existsSync(distFile)) {
  console.error(failures.map((f) => `✗ ${f}`).join('\n'));
  process.exit(1);
}

const html = fs.readFileSync(distFile, 'utf8');
const kb = (Buffer.byteLength(html) / 1024).toFixed(1);

check(!/<script[^>]+src=/.test(html), '没有外链脚本');
check(!/<link[^>]+rel="stylesheet"/.test(html), '没有外链样式');
check(!/(?:src|href|data-src)="(?!data:|\/\/|#)[^"]+\.(?:js|css|png|jpe?g|webp|ico|mp3)"/.test(html), '没有未内联的资源引用');
check(!html.includes('./assets/'), '没有残留的 ./assets 相对路径');
check((html.match(/<script>/g) ?? []).length === 6, '脚本段数为 6');
check((html.match(/<style>/g) ?? []).length === 1, '样式段数为 1');
check(html.includes('<canvas id="scene"'), '画布节点存在');
check(html.includes('const footData='), '脚部网格数据已内联');
check(html.includes('three.js authors'), 'three.js 许可证声明仍在');
check(html.includes('data:audio/mpeg;base64,'), '背景音乐已内联');
check(html.includes('data:image/webp;base64,'), '脚部照片已内联');

const contains = ['#musicPlayer', '#materialPanel', '#denier', '#immersiveToggle', '#guide'];
for (const id of contains) check(html.includes(id), `关键节点 ${id} 存在`);

if (fs.existsSync(rootFile)) {
  const hash = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  check(hash(rootFile) === hash(distFile), '根目录 index.html 与 dist 产物一致');
}

console.log(`\n产物大小 ${kb} KB`);
if (failures.length) {
  console.error(`\n校验失败 ${failures.length} 项`);
  process.exit(1);
}
console.log('全部校验通过');
