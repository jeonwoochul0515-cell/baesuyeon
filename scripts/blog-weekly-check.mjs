// SessionStart 훅 — public/columns/*의 최신 datePublished로부터 7일 이상 지났으면
// Claude 컨텍스트에 "주간 칼럼 절차를 실행하라"는 안내를 주입한다. 안 지났으면 아무 출력도 없다.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const COLUMNS_DIR = join(ROOT, 'public', 'columns');
const RUNBOOK = join(ROOT, 'scripts', 'weekly-blog-runbook.md');
const DAYS_THRESHOLD = 7;

function latestColumnDate() {
  if (!existsSync(COLUMNS_DIR)) return null;
  let latest = null;
  for (const entry of readdirSync(COLUMNS_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const p = join(COLUMNS_DIR, entry.name, 'index.html');
    if (!existsSync(p)) continue;
    const html = readFileSync(p, 'utf-8');
    const m = html.match(/"datePublished":\s*"(\d{4}-\d{2}-\d{2})"/);
    if (!m) continue;
    const d = new Date(`${m[1]}T00:00:00`);
    if (!latest || d > latest) latest = d;
  }
  return latest;
}

const last = latestColumnDate();
if (!last || isNaN(last)) {
  console.error('[blog-weekly-check] columns에서 최신 datePublished를 못 읽음 — 훅 건너뜀');
  process.exit(0);
}

const days = Math.floor((Date.now() - last.getTime()) / 86400000);
if (days < DAYS_THRESHOLD) {
  process.exit(0); // 아직 안 됨 — 아무 출력도 하지 않는다(세션마다 소음 방지).
}

const context = [
  `[이룸수학 주간 칼럼 자동화] 마지막 칼럼 발행(${last.toISOString().slice(0, 10)})으로부터 ${days}일 지났습니다(기준 ${DAYS_THRESHOLD}일).`,
  `scripts/weekly-blog-runbook.md 절차대로 이번 주 칼럼 주제를 실제 검색어 데이터로 조사하고,`,
  `/columns/ 형식(질문형 헤딩+두괄식 정답+FAQ 스키마+저자 박스)으로 새 칼럼을 작성한 뒤,`,
  `columns 목록·sitemap.xml·llms.txt·홈 링크를 갱신하고 build→deploy→production 확인→IndexNow까지 마치세요.`,
  existsSync(RUNBOOK) ? '' : '(주의: runbook 파일이 아직 없습니다 — 없으면 이 문구만 보고 스스로 절차를 재구성하세요.)',
].filter(Boolean).join(' ');

console.log(JSON.stringify({
  hookSpecificOutput: {
    hookEventName: 'SessionStart',
    additionalContext: context,
  },
}));
