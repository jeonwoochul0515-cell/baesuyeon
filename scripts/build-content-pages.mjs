import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const viteBin = resolve(projectRoot, 'node_modules/vite/bin/vite.js');
const configPath = resolve(projectRoot, 'vite.content.config.ts');
const distRoot = resolve(projectRoot, 'dist');

const contentPages = [
  'columns/index.html',
  'columns/jungdeung-naesin-gichul/index.html',
  'columns/gyeongju-math-academy-guide/index.html',
  'columns/gyeongju-naesin-math/index.html',
  'columns/gyeongju-math-academy-cost/index.html',
  'columns/tutoring-vs-academy/index.html',
  'privacy/index.html',
];

if (!existsSync(viteBin)) {
  throw new Error(`Vite 실행 파일을 찾을 수 없습니다: ${viteBin}`);
}

const build = spawnSync(
  process.execPath,
  [viteBin, 'build', '--config', configPath],
  { cwd: projectRoot, env: process.env, stdio: 'inherit' },
);

if (build.error) {
  throw build.error;
}
if (build.status !== 0) {
  process.exit(build.status ?? 1);
}

const assetFiles = [
  resolve(distRoot, 'content-assets/content-pages.js'),
  resolve(distRoot, 'content-assets/content-pages.css'),
];
assetFiles.forEach((asset) => {
  if (!existsSync(asset)) {
    throw new Error(`콘텐츠 페이지 번들 생성 결과가 없습니다: ${asset}`);
  }
});

const cssTag =
  '<link rel="stylesheet" href="/content-assets/content-pages.css" data-iroom-content-assets="content-pages-css" />';
const scriptTag =
  '<script type="module" src="/content-assets/content-pages.js" data-iroom-content-assets="content-pages-js"></script>';

contentPages.forEach((relativePath) => {
  const filePath = resolve(distRoot, relativePath);
  if (!existsSync(filePath)) {
    throw new Error(`정적 콘텐츠 페이지를 찾을 수 없습니다: ${filePath}`);
  }

  let html = readFileSync(filePath, 'utf8');
  if (!html.includes('data-iroom-content-assets="content-pages-css"')) {
    const headClose = html.indexOf('</head>');
    if (headClose < 0) {
      throw new Error(`</head> 삽입 지점이 없습니다: ${filePath}`);
    }
    html = `${html.slice(0, headClose)}  ${cssTag}\n${html.slice(headClose)}`;
  }

  if (!html.includes('data-iroom-content-assets="content-pages-js"')) {
    const bodyClose = html.lastIndexOf('</body>');
    if (bodyClose < 0) {
      throw new Error(`</body> 삽입 지점이 없습니다: ${filePath}`);
    }
    html = `${html.slice(0, bodyClose)}  ${scriptTag}\n${html.slice(bodyClose)}`;
  }

  writeFileSync(filePath, html);
});

