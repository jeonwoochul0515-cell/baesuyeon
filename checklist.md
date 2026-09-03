# SEO/GEO/AEO 최적화 체크리스트

## A. 기술 토대
- [x] robots.txt — 검색봇 + Yeti + AI 검색봇 명시 허용
- [x] sitemap.xml — lastmod 최신화(2026-06-23)
- [x] llms.txt 추가

## B. 메타 / 구조화 데이터 (index.html)
- [x] og:image 추가 (1200×630 생성)
- [x] twitter:card → summary_large_image, twitter:image 추가
- [x] og:image:width/height/alt
- [x] sameAs에 인스타그램 추가
- [x] alternateName 중복 제거
- [x] aggregateRating ↔ 화면 후기 정합 확인 (3건 정합, 유지)

## C. 프리렌더 (SPA → 정적 본문)
- [x] vite-react-ssg 도입 (single-page)
- [x] main.tsx 엔트리 변경
- [x] build 스크립트 변경
- [x] dist/index.html 본문에 실제 텍스트 출력 확인
- [x] SSR-unsafe 코드 점검(이상 없음)
- [x] noscript 폴백 제거(프리렌더로 중복)

## D. 성능
- [x] teacher.png 7.9MB → teacher.webp 72KB
- [x] img width/height/loading=lazy/decoding=async
- [x] 미사용 teacher.png 삭제

## E. 검증
- [x] npm run build 성공
- [x] dist 산출물에 본문 HTML 포함 확인 (h1 1개)
- [x] npm run lint 통과

## 후속 (배포 후, 사용자)
- [ ] 네이버 Search Advisor·구글 GSC 사이트맵 재제출 + 수집요청
- [ ] (선택) hero h1 키워드 보강 협의

---

## 2026-07-21 재최적화 (채점 83.3 → 100, 목표 95 달성)
- [x] sitemap lastmod 최신화(2026-07-21)
- [x] keywords 중복 제거·24개로 정리
- [x] h1 브랜드·지역 키워드 보강
- [x] FAQ 4→7문항 확장(화면↔JSON-LD 동기화)
- [x] 화면 FAQ 질문형 h3 헤딩
- [x] 구조화 데이터: WebPage/Person/Course+Offer/HowTo/Review 추가
- [x] build·lint 통과, 6축 전부 100점

---

## 2026-08-11 AEO 칼럼 4편 추가 ("경주 수학학원" AI 인용 타깃)
- [x] /columns/ 목록 페이지 + 칼럼 4편 정적 HTML 생성 (public/columns/)
  - [x] 경주 수학학원 고르는 기준 5가지 (gyeongju-math-academy-guide)
  - [x] 경주 고등학교 내신 수학 대비법 (gyeongju-naesin-math)
  - [x] 경주 수학학원비 총정리 (gyeongju-math-academy-cost)
  - [x] 수학과외 vs 수학학원 (tutoring-vs-academy)
- [x] 각 페이지: 질문형 h1/h2 + 두괄식 정답 박스 + Article/FAQPage/BreadcrumbList JSON-LD + canonical/OG
- [x] sitemap.xml 1→6 URL 확장, llms.txt 칼럼 섹션 추가
- [x] 홈 Footer에 칼럼 <a href> 링크 5개 (크롤 경로)
- [x] build·lint 통과, dist 산출물·JSON-LD 파싱·h1=1 검증
- [ ] 배포 후 GSC·네이버 Search Advisor 사이트맵 재제출 + 수집요청 (사용자)
- [ ] 프람피(오늘학교) 학원 등록: https://academy.prompie.com/administrators/intro/ (사용자)
- [ ] 학부모 리뷰 확보 — 네이버 플레이스·디렉터리 (사용자)
- [ ] 1개월 뒤 ChatGPT/Perplexity에 "경주 수학학원 추천" 질의해 인용 여부 점검

---

## 2026-09-02 호객꾼 설치 — 상담 챗봇 "이룸쌤"

### 0. 확정 사항 (사용자)
- [x] 손님 페르소나 — 경주 황성동 중·고등 자녀를 둔 학부모(주로 어머니). 성적이 걱정돼 밤에 검색
- [x] 캐릭터 — **이룸쌤**, 30대 여성 상담실장, 차분하고 또박또박, 신뢰감
- [x] 전환 목표 — **성함+전화번호 접수** → 원장님(010-4812-6947) 문자
- [x] 문자 내용 — 이름·연락처·학년·유입경로 + **대화 요약 + 대화 전문**
- [x] 기존 "온라인 상담 신청" 폼도 같은 접수 서버에 연결(지금은 아무 데도 안 보내는 가짜)
- [x] 실시간 직통 대화(운영자 합류)는 이번 범위 제외

### 1. 캐릭터 이미지
- [x] 기본 이미지 1장 생성 → 표정 5종 파생(동일 인물)
- [x] 480px JPEG 5종 + idle 영상(눈 깜빡임 루프) → `public/iroom/`

### 2. 서버 (Cloudflare Pages Functions)
- [x] `functions/api/chat.ts` — 이룸쌤 SYSTEM + 이중엔진(Claude/Workers AI) + 가드 6종
- [x] `functions/api/consult.ts` — 접수 → 솔라피 LMS(요약+전문)
- [x] `functions/api/chat-relay.ts` — 접수 후 이어진 대화 추가 보고
- [x] `functions/api/_sms.ts` — 솔라피 HMAC 발송 헬퍼

### 3. 위젯
- [x] `src/components/common/IroomChat.tsx` (원페이지 → 섹션 IntersectionObserver 안내)
- [x] `src/styles/iroom.css` (**wrap pointer-events 함정 반영**)
- [x] `src/lib/entry.ts` 유입경로 판별
- [x] `src/components/common/QuickLead.tsx` 인챗 접수 폼

### 4. 기존 화면 연결
- [x] ContactSection 폼 → `/api/consult` 실제 전송 + 동의 체크
- [x] App.tsx에 위젯 장착

### 5. 개인정보 (사이트에 방침이 아예 없음 — 신규 작성)
- [x] `public/privacy/index.html` 개인정보처리방침(챗봇 조항·위탁표 포함)
- [x] 접수 폼 필수 동의 + 방침 링크, 방침 URL 200 확인

### 6. 배포 설정
- [x] Workers AI 바인딩(Pages API PATCH)
- [x] 시크릿 — ANTHROPIC_API_KEY / SOLAPI_API_KEY / SOLAPI_API_SECRET / SOLAPI_SENDER / ALERT_TO_PHONE

### 7. 검증
- [x] 챗봇 시나리오 13종(기본·정체·핵심상담·오프토픽·단정유도·대화창 전화번호·모순 등)
- [x] 클릭 가로채기(elementFromPoint) 검사
- [x] 프리렌더 dist에 위젯 흔적 0
- [x] build·lint·functions 타입체크 통과
- [x] 접수 실발송(챗봇·홈폼·이어짐 3종 모두 도착 확인)(문자 도착 확인)
- [x] 배포 후 프로덕션 스모크 + IndexNow

### 남은 것 (사용자 판단)
- [ ] 원장님께 "테스트 문자 2통은 시험 발송이었다" 안내 (2026-09-02 00:41·00:43 발송분)
- [ ] 칼럼 페이지(/columns/*)에도 이룸쌤 붙일지 — 지금은 홈에만 있다(별도 바닐라 JS 위젯 필요)
- [x] 학점나비 프로모 모달이 첫 화면을 덮어 이룸쌤과 겹친다 → **2026-09-03 모달 완전 제거로 해결**(사용자 선택). 상세는 context-notes.md 참조

---

## 2026-09-03 SEO/AEO/GEO 루프엔지니어링 (목표 3영역 각 97점↑)

- [x] `scripts/seo-score.mjs` 신규 작성 — dist+public을 읽어 SEO/AEO/GEO 3영역 100점 만점 자동 채점
- [x] 기준점 측정: SEO 95.6 / AEO 56.2(스코어러 버그로 저평가, 실제는 더 높음) / GEO 100.0
- [x] 스코어러 버그 수정: `@graph`로 묶인 FAQPage/Article 인식 못 하던 것, `<ul style=...>`처럼 속성 붙은 리스트 태그 인식 못 하던 것
- [x] 칼럼 4편의 "자주 묻는 질문"(화면)이 FAQPage 스키마와 어긋나 있던 것을 스키마 4문항 기준으로 전부 재정렬 (구글 FAQ 리치결과 정책 위반 소지 해소)
- [x] 홈 프로그램 섹션 체크리스트를 순수 div → `<ul><li>` 시맨틱 마크업으로 전환 (시각적 변화 없음, 로컬 프리뷰로 확인)
- [x] 신선도 갱신: 홈 WebPage dateModified, 칼럼 4편 Article dateModified, sitemap.xml lastmod 6건, llms.txt 최종 업데이트 → 전부 2026-09-03
- [x] 최종 채점: **SEO 100 / AEO 100 / GEO 100** (npm run build → node scripts/seo-score.mjs)
- [x] 배포(production 확인) + IndexNow 통지(6 URL, 네이버·공용 둘 다 200)

### 유지보수
- `scripts/seo-score.mjs`는 재사용 가능한 도구다. 앞으로 콘텐츠를 바꿀 때마다 `npm run build && node scripts/seo-score.mjs`로 재채점할 것.
- 칼럼 dateModified가 오늘로 갱신됐으므로, 다음에 실제로 문구를 고칠 때도 반드시 같은 날짜로 갱신할 것(신선도 신호를 거짓으로 만들지 말 것 — 실제 변경이 있을 때만 갱신).

---

## 2026-09-03 주간 칼럼 자동화 (SEO 지속 성장)

- [x] `scripts/blog-weekly-check.mjs` — SessionStart 훅, 마지막 칼럼 발행 후 7일 지나면 자동 안내
- [x] `.claude/settings.local.json`에 훅 등록 (프로젝트 로컬, git 추적 안 됨)
- [x] `scripts/weekly-blog-runbook.md` — 훅이 뜰 때 따라야 할 전체 절차서
- [x] `src/data/columns.ts` — 칼럼 목록 단일 출처 (Footer.tsx·BlogSection.tsx 리팩터링)
- [x] 1호 칼럼 발행: "경주여중·경주중·계림중 수학 내신 기출문제" — 실제 검색어 근거, SEO 100/AEO 100/GEO 100
- [x] 배포 + production 확인 + IndexNow(7 URL) 통지

### 남은 것
- [ ] 대표님이 다음에 Claude Code를 열면 훅이 바로 뜬다(이미 7일 넘은 칼럼이 있으면) — 정상 동작이니 놀라지 말 것
- [ ] 완전 무인(세션 없이도 매주 자동) 은 별도 인프라(GitHub Actions 등) 필요, 미착수
