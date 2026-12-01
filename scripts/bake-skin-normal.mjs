/* global Image, ImageData, document */
/**
 * 烘焙皮肤法线贴图。
 *
 * 输入：src/assets/textures/skin-dermis.jpg（毛孔高度、血色、色素）与 skin-grain.png（高频颗粒）
 * 输出：src/assets/textures/skin-normal.webp
 *   R/G = 毛孔与颗粒合并后的斜率（放大 3 倍存储，着色器解码时除以 3）
 *   B   = 毛囊遮罩（供油光与角质使用）
 *   A   = 毛孔高度
 *
 * 需要 Playwright 与一个 Chromium（浏览器负责解码 JPEG/PNG，Node 侧没有解码依赖）：
 *   npm i -D playwright && npx playwright install chromium
 * 然后：npm run bake:skin-normal
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const srcDir = path.join(root, 'src');
const output = path.join(srcDir, 'assets', 'textures', 'skin-normal.webp');

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  console.error('缺少 Playwright，请先执行：npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}

const mime = { '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (url === '/' || url === '/__bake') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!DOCTYPE html><meta charset="utf-8"><title>bake</title>');
    return;
  }
  const file = path.join(srcDir, url);
  if (!file.startsWith(srcDir) || !fs.existsSync(file)) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'Content-Type': mime[path.extname(file).toLowerCase()] ?? 'application/octet-stream' });
  res.end(fs.readFileSync(file));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;

const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
const page = await browser.newPage();
await page.goto(`http://127.0.0.1:${port}/__bake`, { waitUntil: 'load' });

const dataUrl = await page.evaluate(async () => {
  const N = 768;
  const load = (src) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  const read = (img, w, h) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    return ctx.getImageData(0, 0, w, h).data;
  };

  const dermis = read(await load('./assets/textures/skin-dermis.jpg'), N, N);
  const grainImg = await load('./assets/textures/skin-grain.png');
  const GN = grainImg.naturalWidth || 192;
  const grainRaw = read(grainImg, GN, GN);
  const G = new Float32Array(GN * GN * 3);
  for (let i = 0; i < GN * GN; i++) {
    G[i * 3] = grainRaw[i * 4] / 255;
    G[i * 3 + 1] = grainRaw[i * 4 + 1] / 255;
    G[i * 3 + 2] = grainRaw[i * 4 + 2] / 255;
  }

  const smoothstep = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const height = (x, y) => dermis[(((y % N) + N) % N) * N * 4 + (((x % N) + N) % N) * 4 + 2] / 255;

  const sample = new Float32Array(3);
  const grainAt = (u, v) => {
    const fx = u * GN, fy = v * GN;
    const x0 = Math.floor(fx), y0 = Math.floor(fy);
    const tx = fx - x0, ty = fy - y0;
    const wrap = (n) => ((n % GN) + GN) % GN;
    const ia = (wrap(y0) * GN + wrap(x0)) * 3;
    const ib = (wrap(y0) * GN + wrap(x0 + 1)) * 3;
    const ic = (wrap(y0 + 1) * GN + wrap(x0)) * 3;
    const id = (wrap(y0 + 1) * GN + wrap(x0 + 1)) * 3;
    for (let k = 0; k < 3; k++) {
      sample[k] = (G[ia + k] * (1 - tx) + G[ib + k] * tx) * (1 - ty) + (G[ic + k] * (1 - tx) + G[id + k] * tx) * ty;
    }
    return sample;
  };

  const out = new Uint8ClampedArray(N * N * 4);
  const SCALE = 3;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 4;
      const u = (x + 0.5) / N, v = (y + 0.5) / N;
      const b = height(x, y), fr = dermis[i] / 255, fg = dermis[i + 1] / 255;
      const pore = Math.max(0, 0.535 - b);
      const g = grainAt(u * 3 + 0.032 * (fr - 0.5), v * 3 + 0.032 * (fg - 0.5));
      const gx = g[0], gy = g[1];
      const ridgeX = height(x + 1, y) - b;
      const ridgeY = height(x, y + 1) - b;
      const amp = 1 + 0.6 * smoothstep(0.045, 0.22, pore);
      out[i] = (0.5 + ((gx - 0.502) * 0.49 - ridgeX * 0.83) * amp * SCALE) * 255;
      out[i + 1] = (0.5 + ((gy - 0.502) * 0.49 - ridgeY * 0.83) * amp * SCALE) * 255;
      out[i + 2] = smoothstep(0.045, 0.22, pore) * 255;
      out[i + 3] = b * 255;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = N;
  canvas.getContext('2d').putImageData(new ImageData(out, N, N), 0, 0);
  return canvas.toDataURL('image/webp', 0.92);
});

fs.writeFileSync(output, Buffer.from(dataUrl.split(',')[1], 'base64'));
await browser.close();
server.close();
console.log(`✓ 已生成 ${path.relative(root, output).split(path.sep).join('/')} (${(fs.statSync(output).size / 1024).toFixed(1)} KB)`);
