// SEO/AEO/GEO 세 영역을 각각 100점 만점으로 채점하는 도구. dist 빌드 + public 정적 파일을 읽어 판정한다.
// 사용: node scripts/seo-score.mjs [dist경로]
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const DIST = process.argv[2] || join(ROOT, 'dist');
const DOMAIN = 'iroommath.com';
const TODAY = new Date();

const results = { SEO: [], AEO: [], GEO: [] };
function check(pillar, name, pass, weight, note = '') {
  results[pillar].push({ name, pass, weight, note });
}

function readIfExists(p) {
  return existsSync(p) ? readFileSync(p, 'utf-8') : null;
}

function findHtmlFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    const st = statSync(p);
    if (st.isDirectory()) out.push(...findHtmlFiles(p));
    else if (entry.endsWith('.html')) out.push(p);
  }
  return out;
}

function extractJsonLd(html) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const parsed = [];
  for (const b of blocks) {
    try {
      parsed.push(JSON.parse(b[1]));
    } catch (e) {
      parsed.push({ __parseError: String(e), __raw: b[1].slice(0, 80) });
    }
  }
  return parsed;
}

// @graph로 묶인 블록(Article+BreadcrumbList+FAQPage 한 script에 동봉)을 펼쳐 평평한 목록으로 만든다.
function flattenLd(ld) {
  const out = [];
  for (const b of ld) {
    if (Array.isArray(b['@graph'])) out.push(...b['@graph']);
    else out.push(b);
  }
  return out;
}

function daysSince(dateStr) {
  const d = new Date(dateStr);
  if (isNaN(d)) return Infinity;
  return Math.floor((TODAY - d) / 86400000);
}

// ---------- 파일 수집 ----------
if (!existsSync(DIST)) {
  console.error(`dist 없음: ${DIST} — 먼저 npm run build 실행할 것`);
  process.exit(1);
}
const htmlFiles = findHtmlFiles(DIST).filter((p) => !p.includes(`${join('dist', '.vite')}`));
const pages = htmlFiles.map((p) => ({ path: p, rel: p.slice(DIST.length).replace(/\\/g, '/'), html: readFileSync(p, 'utf-8') }));
const home = pages.find((p) => p.rel === '/index.html' || p.rel === 'index.html');
const columnPages = pages.filter((p) => p.rel.includes('/columns/') && p.rel !== '/columns/index.html');

const robotsTxt = readIfExists(join(DIST, 'robots.txt'));
const sitemapXml = readIfExists(join(DIST, 'sitemap.xml'));
const llmsTxt = readIfExists(join(DIST, 'llms.txt'));
const indexNowKeyFiles = existsSync(DIST) ? readdirSync(DIST).filter((f) => /^[0-9a-f]{20,}\.txt$/i.test(f)) : [];

// ================= SEO =================
check('SEO', 'robots.txt 존재 + Sitemap: 명시', !!robotsTxt?.includes('Sitemap:'), 8);
check('SEO', 'robots.txt에 Yeti/Googlebot/bingbot 허용', !!(robotsTxt?.includes('Yeti') && robotsTxt?.includes('Googlebot') && robotsTxt?.includes('bingbot')), 6);
check('SEO', 'robots.txt가 JS/CSS 차단 안 함', !robotsTxt?.match(/Disallow:\s*\/(assets|src)/), 4);

if (sitemapXml) {
  const locs = [...sitemapXml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  const lastmods = [...sitemapXml.matchAll(/<lastmod>(.*?)<\/lastmod>/g)].map((m) => m[1]);
  const allSameDomain = locs.every((l) => l.includes(DOMAIN));
  const allHttps = locs.every((l) => l.startsWith('https://'));
  const freshest = lastmods.length ? Math.min(...lastmods.map(daysSince)) : Infinity;
  const staleCount = lastmods.filter((l) => daysSince(l) > 60).length;
  check('SEO', `sitemap.xml 유효 (URL ${locs.length}개, 전부 ${DOMAIN} 도메인+https)`, allSameDomain && allHttps && locs.length > 0, 8);
  check('SEO', `sitemap lastmod 신선도 (60일 이내 아닌 URL ${staleCount}/${locs.length}개)`, staleCount === 0, 7, `최신 lastmod ${freshest}일 전`);
  // 실제 페이지 수와 sitemap URL 수 대조 (noindex 페이지는 sitemap에서 빠지는 게 정상이므로 제외)
  const missingFromSitemap = pages.filter((p) => {
    if (/name="robots" content="noindex/.test(p.html)) return false;
    const urlPath = p.rel.replace(/index\.html$/, '');
    return !locs.some((l) => l.endsWith(urlPath) || l.endsWith(urlPath.replace(/\/$/, '')));
  });
  check('SEO', `dist의 모든 페이지가 sitemap에 등재됨 (누락 ${missingFromSitemap.length}건)`, missingFromSitemap.length === 0, 5, missingFromSitemap.map((p) => p.rel).join(', '));
} else {
  check('SEO', 'sitemap.xml 존재', false, 20);
}

// 페이지별 title/description/canonical/h1
const titles = [];
for (const p of pages) {
  const title = p.html.match(/<title>(.*?)<\/title>/s)?.[1];
  const desc = p.html.match(/<meta name="description" content="(.*?)"/s)?.[1];
  const canonical = p.html.match(/<link rel="canonical" href="(.*?)"/)?.[1];
  const h1s = [...p.html.matchAll(/<h1[ >]/g)];
  const viewport = p.html.includes('name="viewport"');
  titles.push({ rel: p.rel, title });
  check('SEO', `[${p.rel}] title/description 존재`, !!title && !!desc, 2);
  check('SEO', `[${p.rel}] canonical 자기참조`, !!canonical && canonical.includes(DOMAIN), 2);
  check('SEO', `[${p.rel}] h1 정확히 1개 (실제 ${h1s.length}개)`, h1s.length === 1, 2);
  check('SEO', `[${p.rel}] viewport 메타`, viewport, 1);
}
const dupTitles = titles.filter((t, i) => titles.findIndex((t2) => t2.title === t.title) !== i);
check('SEO', `title 중복 없음 (중복 ${dupTitles.length}건)`, dupTitles.length === 0, 5, dupTitles.map((t) => t.rel).join(', '));

// OG 이미지
if (home) {
  const hasOgImage = /og:image:width/.test(home.html) && /og:image:height/.test(home.html);
  const hasTwitter = /twitter:card/.test(home.html);
  check('SEO', '홈 OG 이미지 크기 명시 + 트위터카드', hasOgImage && hasTwitter, 6);
}

// 구조화 데이터: Organization/LocalBusiness
if (home) {
  const raw = extractJsonLd(home.html);
  const ld = flattenLd(raw);
  const hasOrg = ld.some((b) => ['Organization', 'EducationalOrganization', 'LocalBusiness'].includes(b['@type']));
  const hasSameAs = ld.some((b) => Array.isArray(b.sameAs) && b.sameAs.length >= 1);
  const parseErrors = raw.filter((b) => b.__parseError);
  check('SEO', '홈에 Organization/LocalBusiness 구조화 데이터', hasOrg, 6);
  check('SEO', '홈 구조화 데이터에 sameAs(연관채널)', hasSameAs, 3);
  check('SEO', `구조화 데이터 JSON 파싱 오류 없음 (오류 ${parseErrors.length}건)`, parseErrors.length === 0, 4);
}

// 파비콘
if (home) {
  check('SEO', '파비콘 절대/상대 경로 마크업', /rel="icon"/.test(home.html), 2);
}

// ================= AEO =================
function analyzeAeo(page, label) {
  const html = page.html;
  const ld = flattenLd(extractJsonLd(html));
  const faqLd = ld.find((b) => b['@type'] === 'FAQPage');
  // 화면 텍스트에서 질문형 헤딩 추출 — FAQ는 h3(summary 안), 칼럼 본문은 h2에 질문이 옴. 둘 다 본다.
  const bodyQuestions = [...html.matchAll(/<h[23][^>]*>([^<]*\?)<\/h[23]>/g)].map((m) => m[1].trim());
  const bodyQuestionsAlt = [...html.matchAll(/Q\.\s*([^<]+\?)/g)].map((m) => m[1].trim());
  const allBodyQ = [...new Set([...bodyQuestions, ...bodyQuestionsAlt])];

  if (faqLd) {
    const ldQuestions = (faqLd.mainEntity || []).map((q) => q.name?.trim());
    const matched = ldQuestions.filter((q) => allBodyQ.some((bq) => bq.includes(q?.slice(0, 10) || '\0')));
    check('AEO', `[${label}] FAQPage 스키마 존재 (${ldQuestions.length}문항)`, ldQuestions.length > 0, 6);
    check('AEO', `[${label}] FAQ 화면↔스키마 1:1 동기화`, matched.length === ldQuestions.length && ldQuestions.length > 0, 6, `화면에서 매칭된 질문 ${matched.length}/${ldQuestions.length}`);
  } else {
    check('AEO', `[${label}] FAQPage 스키마 존재`, false, 12);
  }

  // 질문형 헤딩 존재 여부 (h2+h3 통틀어) — 홈은 FAQ h3가, 칼럼은 본문 h2가 이 역할을 한다.
  const h2h3 = [...html.matchAll(/<h[23][^>]*>([^<]*)<\/h[23]>/g)].map((m) => m[1].trim());
  const questionHeadings = h2h3.filter((h) => h.includes('?') || /어떻게|무엇|왜|어디|언제|얼마/.test(h));
  check('AEO', `[${label}] 질문형 헤딩 존재 (${questionHeadings.length}개)`, questionHeadings.length >= 3, 6);

  // 두괄식 정답 박스
  const hasAnswerBox = /answer-box|"answer"|acceptedAnswer/.test(html);
  check('AEO', `[${label}] 두괄식 정답(answer-box류) 존재`, hasAnswerBox, 5);

  // 표/리스트 사용
  const hasTable = /<table/.test(html);
  check('AEO', `[${label}] 비교/절차용 표 또는 목록 사용`, hasTable || /<ol[ >]|<ul[ >]/.test(html), 3);
}
if (home) analyzeAeo(home, 'home');
columnPages.forEach((p) => analyzeAeo(p, p.rel));

// ================= GEO =================
const AI_BOTS = ['OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'Perplexity-User', 'Claude-SearchBot', 'Claude-User', 'Google-Extended'];
if (robotsTxt) {
  const allowedBots = AI_BOTS.filter((b) => robotsTxt.includes(b));
  check('GEO', `AI 검색봇 robots.txt 허용 (${allowedBots.length}/${AI_BOTS.length})`, allowedBots.length === AI_BOTS.length, 15, AI_BOTS.filter((b) => !allowedBots.includes(b)).join(', '));
} else {
  check('GEO', 'AI 검색봇 robots.txt 허용', false, 15);
}

if (llmsTxt) {
  check('GEO', 'llms.txt 존재', true, 8);
  const updateLine = llmsTxt.match(/최종 업데이트[:：]?\s*([\d-]+)/);
  const days = updateLine ? daysSince(updateLine[1]) : Infinity;
  check('GEO', `llms.txt 신선도 (${days === Infinity ? '표시 없음' : days + '일 전'})`, days <= 60, 6);
  check('GEO', 'llms.txt에 칼럼/링크 섹션 포함', /https:\/\//.test(llmsTxt), 4);
} else {
  check('GEO', 'llms.txt 존재', false, 18);
}

check('GEO', 'IndexNow 키 파일 루트에 존재', indexNowKeyFiles.length > 0, 8);

// 인용 가능한 사실(통계·숫자) 밀도 — 칼럼 페이지 기준
function countStats(html) {
  const text = html.replace(/<[^>]+>/g, ' ');
  const numMatches = text.match(/\d+(년|개|명|점|만원|원|%|위|배)/g) || [];
  return numMatches.length;
}
for (const p of columnPages) {
  const n = countStats(p.html);
  check('GEO', `[${p.rel}] 인용 가능한 수치·통계 밀도 (${n}건)`, n >= 8, 4);
}
if (home) {
  const n = countStats(home.html);
  check('GEO', `[home] 인용 가능한 수치·통계 밀도 (${n}건)`, n >= 10, 6);
}

// 엔티티 일관성(NAP) — 전화번호가 모든 페이지에서 동일한지
const PHONE = '010-4812-6947';
const napMismatch = pages.filter((p) => !p.html.includes(PHONE) && !p.html.includes(PHONE.replace(/-/g, '')));
check('GEO', `NAP(전화번호) 전 페이지 일관성 (불일치 ${napMismatch.length}건)`, napMismatch.length === 0, 8, napMismatch.map((p) => p.rel).join(', '));

// 신선도 — 홈 + 칼럼 dateModified
if (home) {
  const ld = extractJsonLd(home.html);
  const webpage = ld.find((b) => b['@type'] === 'WebPage');
  const days = webpage?.dateModified ? daysSince(webpage.dateModified) : Infinity;
  check('GEO', `[home] dateModified 신선도 (${days === Infinity ? '없음' : days + '일 전'})`, days <= 60, 8);
}
for (const p of columnPages) {
  const graph = flattenLd(extractJsonLd(p.html));
  const art = graph.find((g) => g['@type'] === 'Article');
  const days = art?.dateModified ? daysSince(art.dateModified) : Infinity;
  check('GEO', `[${p.rel}] Article dateModified 신선도 (${days === Infinity ? '없음' : days + '일 전'})`, days <= 60, 5);
}

// ================= 집계 =================
function summarize(pillar) {
  const items = results[pillar];
  const totalWeight = items.reduce((s, i) => s + i.weight, 0);
  const earned = items.reduce((s, i) => s + (i.pass ? i.weight : 0), 0);
  const score = totalWeight ? (earned / totalWeight) * 100 : 0;
  return { score, items, totalWeight, earned };
}

console.log(`\n=== SEO/AEO/GEO 채점 (${new Date().toISOString().slice(0, 10)}) ===\n`);
let overallOk = true;
for (const pillar of ['SEO', 'AEO', 'GEO']) {
  const { score, items } = summarize(pillar);
  const failed = items.filter((i) => !i.pass);
  console.log(`【${pillar}】 ${score.toFixed(1)}점 / 100  (실패 ${failed.length}/${items.length}항목)`);
  for (const f of failed) {
    console.log(`  ✗ [${f.weight}점] ${f.name}${f.note ? ' — ' + f.note : ''}`);
  }
  if (score < 97) overallOk = false;
  console.log('');
}
console.log(overallOk ? '✅ 세 영역 모두 97점 이상 달성' : '❌ 아직 97점 미만인 영역 있음 — 위 실패 항목부터 수정');
process.exit(overallOk ? 0 : 1);
