/**
 * 构建脚本：把 src/ 下的源码打包成单文件 HTML。
 *
 * 产物特点：
 * - 样式、脚本、图片、音频全部内联，无任何外部请求；
 * - 可直接双击打开，也可原样部署到任意静态托管；
 * - 输出 dist/index.html，并同步根目录 index.html（保持仓库可直接打开的旧习惯）。
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const srcDir = path.join(root, 'src');
const distDir = path.join(root, 'dist');

const outFlag = process.argv.indexOf('--out');
const outFile = outFlag > -1 ? path.resolve(root, process.argv[outFlag + 1]) : path.join(distDir, 'index.html');

const read = (p) => fs.readFileSync(p, 'utf8');

/** 收集 assets 目录下的所有文件，建立 ./assets/xxx 到 data URI 的映射。 */
function collectAssets(dir) {
  const map = new Map();
  const mime = {
    '.ico': 'image/x-icon',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.woff2': 'font/woff2',
  };
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      const key = './assets/' + path.relative(path.join(srcDir, 'assets'), full).split(path.sep).join('/');
      const type = mime[path.extname(entry.name).toLowerCase()] ?? 'application/octet-stream';
      map.set(key, `data:${type};base64,${fs.readFileSync(full).toString('base64')}`);
    }
  };
  walk(dir);
  return map;
}

/** 把文本里出现的资源相对路径替换为内联 data URI（长路径优先，避免前缀误匹配）。 */
function inlineAssets(text, assets) {
  const ordered = [...assets].sort((a, b) => b[0].length - a[0].length);
  let result = text;
  for (const [href, dataUri] of ordered) {
    result = result.split(href).join(dataUri);
  }
  return result;
}

function inlineScript(code, file) {
  if (/<\/script/i.test(code)) {
    throw new Error(`${file} 含有 </script 字面量，无法安全内联`);
  }
  return `<script>\n${code.replace(/^\uFEFF/, '')}\n</script>`;
}

const assets = collectAssets(path.join(srcDir, 'assets'));
let html = read(path.join(srcDir, 'index.html'));

html = html.replace(/[ \t]*<link rel="stylesheet" href="([^"]+)">\s*/g, (match, href) => {
  const file = path.join(srcDir, href);
  if (!fs.existsSync(file)) throw new Error(`找不到样式文件 ${href}`);
  return `<style>\n${inlineAssets(read(file), assets).trim()}\n</style>`;
});

html = html.replace(/[ \t]*<script src="([^"]+)"><\/script>\s*/g, (match, href) => {
  const file = path.join(srcDir, href);
  if (!fs.existsSync(file)) throw new Error(`找不到脚本文件 ${href}`);
  return inlineScript(inlineAssets(read(file), assets), href);
});

html = inlineAssets(html, assets);

// 统一行尾，避免内联 vendor 文件的 CRLF 让产物在 git 中反复出现差异
html = html.replace(/\r\n/g, '\n');

if (/<script src=|<link rel="stylesheet"/.test(html)) {
  throw new Error('构建结果仍包含外部资源引用');
}
if (html.includes('./assets/')) {
  const leftover = html.match(/\.\/assets\/[^"'\s)]+/g);
  throw new Error(`以下资源未被内联（检查文件是否存在）：${[...new Set(leftover)].join(', ')}`);
}

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, html);

// 保持根目录 index.html 可双击打开的习惯
const rootCopy = path.join(root, 'index.html');
if (path.resolve(rootCopy) !== outFile) fs.writeFileSync(rootCopy, html);

const kb = (Buffer.byteLength(html) / 1024).toFixed(1);
console.log(`✓ 构建完成 ${path.relative(root, outFile).split(path.sep).join('/')} (${kb} KB)`);
console.log(`  内联资源 ${assets.size} 个，脚本 ${(html.match(/<script>/g) ?? []).length} 段`);
