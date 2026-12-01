import js from '@eslint/js';

/**
 * 项目使用「经典脚本」而非 ES Module：
 * 各脚本按 index.html 中的顺序加载，共享同一个全局词法作用域（与拆分前完全一致）。
 * 因此这里关闭 no-undef，由浏览器实际执行顺序保证依赖可用。
 */
const browserGlobals = {
  window: 'readonly',
  document: 'readonly',
  navigator: 'readonly',
  location: 'readonly',
  history: 'readonly',
  screen: 'readonly',
  localStorage: 'readonly',
  sessionStorage: 'readonly',
  console: 'readonly',
  performance: 'readonly',
  devicePixelRatio: 'readonly',
  requestAnimationFrame: 'readonly',
  cancelAnimationFrame: 'readonly',
  setTimeout: 'readonly',
  clearTimeout: 'readonly',
  setInterval: 'readonly',
  clearInterval: 'readonly',
  queueMicrotask: 'readonly',
  getComputedStyle: 'readonly',
  matchMedia: 'readonly',
  atob: 'readonly',
  btoa: 'readonly',
  fetch: 'readonly',
  URL: 'readonly',
  URLSearchParams: 'readonly',
  Blob: 'readonly',
  File: 'readonly',
  FormData: 'readonly',
  Image: 'readonly',
  Audio: 'readonly',
  AudioContext: 'readonly',
  Event: 'readonly',
  CustomEvent: 'readonly',
  AbortController: 'readonly',
  ResizeObserver: 'readonly',
  IntersectionObserver: 'readonly',
  MutationObserver: 'readonly',
  Path2D: 'readonly',
  DOMParser: 'readonly',
  XMLSerializer: 'readonly',
  HTMLElement: 'readonly',
  HTMLCanvasElement: 'readonly',
  CanvasRenderingContext2D: 'readonly',
  OffscreenCanvas: 'readonly',
  createImageBitmap: 'readonly',
  structuredClone: 'readonly',
  THREE: 'readonly',
};

export default [
  {
    ignores: ['dist/**', 'node_modules/**', 'src/scripts/vendor/**', 'src/scripts/data/**', 'index.html'],
  },
  js.configs.recommended,
  {
    files: ['src/scripts/**/*.js', 'src/**/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'script',
      globals: browserGlobals,
    },
    rules: {
      // 既有代码保留了紧凑写法，下列规则会产生大量噪音而不暴露真实缺陷
      'no-unused-vars': 'off',
      'no-undef': 'off',
      'no-empty': 'off',
      'no-cond-assign': 'off',
      'no-case-declarations': 'off',
      'no-fallthrough': 'off',
      'no-useless-escape': 'off',
      'no-prototype-builtins': 'off',
      'no-control-regex': 'off',
    },
  },
  {
    files: ['scripts/**/*.mjs', 'eslint.config.mjs'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: {
        console: 'readonly',
        process: 'readonly',
        Buffer: 'readonly',
        URL: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
      },
    },
  },
];
