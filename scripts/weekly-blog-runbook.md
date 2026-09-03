# 주간 칼럼 자동화 절차서

`scripts/blog-weekly-check.mjs`(SessionStart 훅)가 마지막 칼럼 발행 후 7일이 지나면 이 절차를 실행하라는
안내를 컨텍스트에 띄운다. 이 문서는 그 안내를 본 세션이 그대로 따라야 할 체크리스트다.

배경: [[iroommath-blog-strategy]] 메모리(전역), `context-notes.md`의 2026-09-03 SEO/AEO/GEO 항목 참고.
2026-09-03에 "네이버 블로그 대신 이 홈페이지에 직접 게시"로 방침이 바뀌었다 — 로그인·크레덴셜이
전혀 필요 없는 방식이라 완전 자동화가 안전하다.

## 1. 주제 조사 (지어내지 말 것 — 반드시 실제 검색어 근거)

- `이룸수학_검색어전체_*.csv`(네이버 검색광고 EXPKEYWORD 리포트)를 최신화: `tools/naver-api`로 지난
  30일 재조회하거나, 기존 CSV가 4주 이내면 재사용.
- 노출 있는 검색어 중 **인명/경쟁학원명이 아닌 일반 의도** 검색어를 클러스터링(예: "OO중 수학 내신기출"
  류가 여러 변형으로 잡히면 하나의 주제로 묶는다).
- **이미 다룬 주제와 겹치지 않게** `public/columns/` 기존 4~N편의 제목·내용을 먼저 확인.
- 시의성(현재 날짜 기준 학사일정 — 중간고사/기말고사/방학 시작 등)을 고려해 우선순위를 정한다.
- 검색 근거가 애매하면(노출이 너무 적거나 전부 경쟁학원명뿐이면) 억지로 주제를 짜내지 말고, 이룸수학이
  실제로 답할 수 있는 학부모 상담 단골 질문 중 아직 안 다룬 것으로 대체해도 된다 — 단 그 경우도 반드시
  근거(상담에서 자주 나온 질문이라는 사실)를 스스로 확인할 것.

## 2. 초안 작성 — 기존 칼럼과 동일한 틀

`public/columns/gyeongju-math-academy-guide/index.html`을 템플릿으로 삼는다:

- `<title>` / `description` / `canonical` / OG 태그
- JSON-LD `@graph`: `Article`(datePublished를 **오늘 날짜**로, dateModified도 동일) +
  `BreadcrumbList` + `FAQPage`(질문 3~4개)
- 본문: 질문형 H1 → 두괄식 답(`.answer-box`, 40~80단어) → 질문형 H2 섹션들(필요하면 표) →
  **"자주 묻는 질문" 섹션은 FAQPage 스키마의 질문·답변과 정확히 1:1 동일하게** (2026-09-03에
  이게 어긋나 있던 걸 발견해 4편 전부 고친 사고가 있었다 — 새로 쓸 때부터 어긋나지 않게 할 것)
- 저자 박스("배수연 원장, 수학 지도 20년"), 관련 칼럼 링크, 전화 CTA, 푸터

**절대 지어내지 말 것**: 특정 학교의 실제 출제 경향·특정 학생의 실제 사례처럼 검증 불가능한 구체적
사실은 만들지 않는다(2026-09-02 챗봇 프롬프트에도 동일 원칙 있음, 2026-09-03 블로그 초안에서도
같은 이유로 "학교별 구체 사례"를 일반 원칙 서술로 대체했음). 통계·수강료·학교명 목록처럼 이미
`src/data/*.ts`에 있는 사실만 인용한다.

## 3. 사이트 반영

- `public/columns/<slug>/index.html` 신규 생성 (slug는 영문 kebab-case)
- `src/data/columns.ts`의 `COLUMNS` 배열 **맨 앞**에 새 항목 추가(최신순 유지) — Footer·BlogSection이
  자동으로 최신 4개만 보여준다
- `public/columns/index.html`(칼럼 목록 페이지)에 카드 추가
- `public/sitemap.xml`에 새 URL 추가 (기존 URL의 lastmod는 실제로 안 고쳤으면 건드리지 말 것)
- `public/llms.txt`에 새 칼럼 링크 추가 + 최종 업데이트 날짜 갱신
- `public/rss.xml`에 새 칼럼 item 추가(네이버 RSS 제출용, 기존 관례 유지)

## 4. 검증 · 배포

```
npm run lint
npm run build
node scripts/seo-score.mjs        # SEO/AEO/GEO 세 영역 97점 이상 확인, 아니면 원인 고치고 재실행
```

배포:
```
export CLOUDFLARE_API_TOKEN=$(tr -d ' \r\n' < /c/Users/jeonw/.cf-token)
export CLOUDFLARE_ACCOUNT_ID=da5ae1edf94b850d8ab9e6042d7236b3
npx wrangler pages deploy dist --project-name baesuyeon --branch main --commit-dirty=true
```

Cloudflare API로 `environment: production` 확인(§15-3 습관 — 브랜치 불일치로 프리뷰에만
올라가는 사고를 막는다). 그다음 `node C:\Users\jeonw\tools\indexnow\indexnow.mjs iroommath.com`로
통지.

## 5. 마무리

- git commit (커밋 메시지에 이번 칼럼 주제와 근거 검색어를 한 줄로 남길 것)
- 사용자에게 짧게 보고: 이번 주 주제·URL·근거 검색어·SEO 점수. 대표님이 확인하고 싶어할 수 있으니
  결과를 숨기지 말고 항상 알릴 것.
- 다음 주기(7일 후)까지는 훅이 다시 조용해진다 — 별도 조치 불필요.
