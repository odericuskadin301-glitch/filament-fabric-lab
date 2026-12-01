# Filament · 织物实验室

基于 three.js 的实时织物材质实验页面。模型可戳按、拉扯、撕扯与环绕观察，丝袜与短裙的织纹、弹性、破损会随交互实时变化，并提供五种站姿、材质面板、八种界面语言与合成音效。

页面是**完全自包含的单文件**：样式、脚本、贴图、音频全部内联，不产生任何外部请求，可直接双击打开或原样部署到任意静态托管。

## 快速开始

```bash
npm install      # 安装 ESLint / Prettier（仅开发期需要）
npm run dev      # 源码模式开发，http://localhost:5173 ，改文件自动刷新
npm run build    # 生成 dist/index.html，并同步根目录 index.html
npm run preview  # 预览构建产物
npm run check    # lint + build + verify 一次跑完
```

只想看效果、不想装依赖：直接打开仓库根目录的 `index.html`。

## 目录结构

```
src/
  index.html                页面骨架（开发时引用外部样式与脚本）
  styles/main.css           全部样式：主题变量、舞台、面板、沉浸模式、响应式
  scripts/
    i18n.js                 八语言词典与文案切换
    vendor/three.min.js     three.js（MIT，保持原样，勿手改）
    textile.js              程序化织物纹理（Canvas2D 生成经编、网眼、斜纹等）
    data/foot-data.js       脚部网格 / UV / AO / 照片的打包数据
    scene.js                场景、材质、姿态、交互与渲染主循环
    audio.js                交互音效与背景音乐
  assets/
    favicon.ico, apple-touch-icon.png
    textures/               真皮、颗粒、烘焙法线与脚部照片贴图
    music.mp3               背景音乐
scripts/
  build.mjs                 零依赖构建：把 src 打成单文件 HTML
  dev.mjs                   本地开发服务器 + 变更推送刷新
  verify.mjs                产物校验（自包含、关键结构、产物一致性）
  bake-skin-normal.mjs      烘焙皮肤法线贴图（需要 Playwright）
```

## 皮肤渲染

皮肤走三层处理，都集中在 `src/scripts/scene.js` 的 `skinAtUV` / `illuminateSkin`：

- **法线贴图**：`skin-normal.webp`（768²）由毛孔高度与颗粒场烘焙而来，RG 是合并后的斜率、B 是毛囊遮罩、A 是毛孔高度。运行时只采样一次，不再用 `textureOffset` 求导。重新烘焙：`npm i -D playwright && npx playwright install chromium`，然后 `npm run bake:skin-normal`。
- **部位遮罩**：`shadeLegSkin` 把膝、胫前、踝骨与大腿内侧的权重叠加进 `dryness`，驱动皮脂高光与角质粗糙度，凹处更油、凸处更干。
- **屏幕空间 SSS**：`skinScattering()` 每帧用半分辨率渲染皮肤背面深度，模糊后作为 `ssThickness` 供 `illuminateSkin` 计算透射量，薄处（脚踝）比厚处（大腿）更容易透红。

## 架构约定

脚本采用**经典脚本**（不是 ES Module），按 `src/index.html` 中的顺序加载，共享同一个全局词法作用域：

```
i18n → three → textile → foot-data → scene → audio
```

- 新增脚本时务必放在正确位置，`foot-data.js` 必须早于 `scene.js`。
- 不要改成 `type="module"`：模块作用域会切断跨脚本共享的 `i18n` / `footData` / `clothSound` / `createTextiles`，并引入不同的严格模式语义。
- 资源一律用 `./assets/...` 相对路径引用；构建脚本会把它们替换为 data URI。

## 构建

`npm run build` 会：

1. 把 `<link rel="stylesheet">` 替换为内联 `<style>`；
2. 按顺序把每个 `<script src>` 替换为内联 `<script>`；
3. 把 `./assets/` 下的图片与音频替换为 data URI；
4. 输出 `dist/index.html`，并同步根目录 `index.html`。

根目录的 `index.html` 与 `dist/index.html` 都是**生成物**，请修改 `src/` 而不是直接改它们。构建若发现未内联的资源或残留外链会直接报错。

## 代码质量

- `npm run lint`：ESLint（flat config）。`src/scripts/vendor` 与 `src/scripts/data` 不参与检查；由于采用跨脚本全局约定，关闭了 `no-undef` 与若干紧凑写法相关规则，保留的规则用于发现真实缺陷（重复键、不可达代码、错误赋值等）。
- `npm run format`：Prettier 只作用于 `scripts/`、根配置文件与 Markdown。浏览器侧源码保持原有紧凑风格，避免整文件重排产生噪声 diff。
- 换行、编码与缩进由 `.editorconfig` / `.gitattributes` 统一为 UTF-8 + LF。

## 持续集成

`.github/workflows/ci.yml` 在 push 与 PR 时执行 `npm ci` → `lint` → `build` → `verify`，并上传构建产物。

## 第三方资源与许可

- three.js — MIT，许可证声明保留在 `src/scripts/vendor/three.min.js` 头部。
- 脚部几何与颜色贴图改编自 CC0 的 MakeHuman 系统资产，说明见 `src/scripts/data/foot-data.js`。
- 原作者、本版改编与背景音乐信息见页面内「作者」面板。
