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
  'columns/math-careless-mistakes/index.html',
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

const contactBar = [
  '<div class="col-contact-spacer" aria-hidden="true"></div>',
  '<nav class="col-contact-bar" data-iroom-contact-bar aria-label="상담 연락">',
  '<a class="ccb-call" href="tel:010-4812-6947">전화 상담</a>',
  '<a class="ccb-kakao" href="https://open.kakao.com/o/pnVVYrki" target="_blank" rel="noopener noreferrer">카카오톡</a>',
  '<a class="ccb-form" href="/#contact">상담 신청</a>',
  '</nav>',
].join('');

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

  // 칼럼은 광고 손님 대부분이 들어오는 화면인데 본문 5화면 동안 연락 수단이 안 보였다(2026-10-28 QA).
  // 홈처럼 아래에 따라오는 상담 막대를 원문 HTML에 넣는다(자바스크립트 없이도 보인다). 처리방침에는 안 넣는다.
  if (relativePath.startsWith('columns/') && !html.includes('data-iroom-contact-bar')) {
    const bodyClose = html.lastIndexOf('</body>');
    if (bodyClose < 0) {
      throw new Error(`</body> 삽입 지점이 없습니다: ${filePath}`);
    }
    html = `${html.slice(0, bodyClose)}  ${contactBar}\n${html.slice(bodyClose)}`;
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

