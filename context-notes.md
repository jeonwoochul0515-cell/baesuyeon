# SEO/GEO/AEO 최적화 — 작업 노트

작업일: 2026-06-23

## 결정 사항 및 근거

### 1. 프리렌더 도입 (vite-react-ssg, single-page)
- **왜**: 기존엔 본문이 JS로만 렌더링되고 정적 HTML엔 noscript 폴백만 존재. AI 크롤러(대부분 JS 미실행)와 1차 색인에 본문이 안 보임.
- **방식**: `vite-react-ssg/single-page` 엔트리로 전환. App이 단일 라우트라 라우터 없이 적용. `main.tsx`가 `createRoot`를 export, build 스크립트는 `vite-react-ssg build`.
- **SSR 안전성**: App의 모든 window/document 접근은 useEffect·핸들러 내부라 SSR 안전. 확인 완료.
- **결과**: dist/index.html 9.5KB→61KB, 본문 텍스트(배수연·후기·프로그램 등) 정적 출력 확인.
- **noscript 제거**: 프리렌더가 실제 본문을 정적 HTML에 넣으므로 noscript는 중복(+h1 중복 유발)이 되어 삭제.

### 2. 이미지 최적화
- teacher.png 7.9MB(1856×2304 RGBA) → **teacher.webp 72KB**(928×1152). ffmpeg libwebp q82. 알파는 실사용 없어 드롭됨.
- AboutSection: src를 .webp로, width/height(928×1152)·loading=lazy·decoding=async 추가(CLS·LCP 개선).
- 원본 teacher.png 삭제(미참조, 배포 용량 절감).

### 3. OG 이미지 생성
- 기존 og:image 없음 → 1200×630 자체 제작(전역 headless to-png로 HTML 렌더, public/og-image.jpg 78KB).
- index.html에 og:image(+width/height/alt), twitter:card=summary_large_image, twitter:image 추가.

### 4. 구조화 데이터/메타 정리
- alternateName 중복("이룸수학" 2회) → ["경주수학학원 이룸수학","황성동수학학원"].
- sameAs에 인스타그램(https://www.instagram.com/iroom_math) 추가.
- aggregateRating(reviewCount 3, 5.0)은 화면 학부모 후기 3건과 정합 → 유지.

### 5. robots.txt / sitemap / llms.txt
- robots.txt: Yeti·Googlebot·bingbot + AI 검색봇(OAI-SearchBot·ChatGPT-User·PerplexityBot·Perplexity-User·Claude-SearchBot·Claude-User·Google-Extended) 명시 허용.
- sitemap lastmod 2026-02-25 → 2026-06-23.
- llms.txt 신규(핵심 정보·실적·내신학교·채널).

### 6. 좌표·우편번호 교정 (실제 주소 기준)
- 기존 35.8562/129.2246/우편 38065는 실제 위치(황성동 용담로104번길)에서 약 1km 오차.
- Nominatim + 우편번호 교차검증 → **35.8666 / 129.2119 / 38082**로 교정. 건물번지는 OSM 미등록이라 도로 중심점 기준.

### 7. 화면 FAQ 섹션 추가 (검증 중 발견한 위반 수정)
- 문제: FAQPage JSON-LD 4문항이 화면엔 전혀 없었음 → 구글 FAQ 정책 + 가이드 "화면 FAQ↔스키마 1:1" 위반.
- 수정: `src/data/faq.ts`(단일 출처) + `FAQSection.tsx`(네이티브 details) 추가, App에 성과→상담 사이 배치.
- 주의: faq.ts와 index.html의 FAQPage JSON-LD는 수동 동기화. faq.ts 수정 시 JSON-LD도 동일하게 맞출 것.
- 검증: dist 본문에 4문항 노출 확인, JSON-LD와 텍스트 일치.

### 8. 블로그 연결 + 최신 글 노출
- 블로그를 kimchi295 → iroommath1(학원 공식, "구 일품배샘수학")로 전 파일 교체.
- `src/data/posts.ts`(RSS 기반 최신 3건) + `BlogSection.tsx` 추가. 정적이라 수동 갱신(파일에 RSS 출처 명시).
- 인스타 @iroom_math는 기존 등록과 동일(QR 확인). "지정 3개 게시물"은 사용자 제공 대기 중.

### 9. 전체 리뉴얼 — "AI 느낌" 제거 (40대 학부모 신뢰형)
- 방향: 깔끔한 모던 화이트 + 딥블루(#2456A6) 단일 포인트. 범위: 전체 시각 개편.
- global.css에 디자인 토큰(:root 변수) 도입, 전 컴포넌트가 var() 참조.
- 제거: 다크 그라데이션 히어로, 떠다니는 수학기호, 그라데이션 텍스트, glow, pulse/shimmer/float 애니메이션, 압박 배지("잔여석"), 이모지 다수, 5색 혼용.
- 색 통일: programs.ts/results.ts의 코랄·퍼플·민트·옐로우 → 블루 계열(+별점만 골드 #C2912F).
- 브랜드색은 유지: 카카오 #FEE500, 네이버 #03C75A, 구글 #4285F4, 인스타 그라데이션.
- 검증: build/lint 통과, 프리뷰 스크린샷으로 hero·program·results 육안 확인.

## 미적용/후속 권장 (사용자 판단 필요)
- **hero h1**이 "우리 아이 수학 성적, 지금이 바꿀 때입니다"(슬로건). SEO상 브랜드·키워드("경주수학학원 이룸수학") 포함 h1이 유리하나 마케팅 카피라 미변경. 필요 시 협의.
- **IndexNow / 수집요청**: 배포 후 네이버 Search Advisor·구글 GSC에 사이트맵 재제출 + 수집요청 권장.
- **GA4/검색콘솔**: 색인·AI 인용 모니터링 루프.

## 검증
- npm run build 성공, npm run lint 통과.
- dist: h1 1개, og:image 4태그, teacher.webp만 참조, 본문 텍스트 정적 출력.

---

## 2026-07-21 재최적화 — 채점 루프 (목표 평균 95)

가이드(NAVER_SEO / SEO·AEO·GEO) 기준 6개 카테고리 자동 채점 스크립트로 기준점 측정 후 부족분 수정.

### 채점 방식
- scratchpad/score.mjs: dist/index.html + public 파일을 읽어 기술토대·메타마크업·구조화데이터·AEO·GEO·EEAT 6축 채점, 평균 산출.
- 기준점 **83.3점** → 수정 후 **100점** (1회차 달성).

### 수정 내역
1. **sitemap.xml** lastmod 2026-06-23 → 2026-07-21 (신선도).
2. **keywords 정리**: index.html·seo.ts 40개(중복 '경주고수학') → 핵심 24개, 중복 제거 (가이드 "키워드 남용 금지").
3. **h1 키워드 보강**: 히어로 h1에 "경주 황성동 중·고등 수학학원 이룸수학" 키워드 라인 추가(슬로건은 유지). 상단 배지는 "반당 최대 5명·20년 경력"으로 변경(중복 회피). ← notes의 미적용 항목 해소.
4. **FAQ 4→7문항**: 소규모 인원·상담 방법·수업 시간 추가. faq.ts ↔ index.html FAQPage JSON-LD 1:1 동기화 유지.
5. **화면 FAQ 질문형 h3**: summary 내 질문을 <h3>로 감싸 AEO 질문형 헤딩 확보.
6. **구조화 데이터 신규 5블록**: WebPage(datePublished/dateModified), Person(배수연), Course(초/중/고 CourseInstance+Offer 수강료), HowTo(4단계 학습 시스템), ItemList+Review(학부모 후기 3건).

### 검증
- npm run build 성공, npm run lint 통과(경고 0).
- dist: h1 1개(키워드 포함), JSON-LD 8블록 전부 파싱 정상, FAQPage 7문항=화면 7문항, HowTo 4스텝, Review 3건.
- 6축 전부 100점, 평균 100.

### 주의(유지보수)
- faq.ts 수정 시 index.html FAQPage JSON-LD도 반드시 동일하게 맞출 것(수동 동기화).
- Course의 Offer 가격(200000/300000/400000)은 programs.ts 수강료와 정합. 요금 변경 시 양쪽 수정.
- 배포 후 네이버 Search Advisor·구글 GSC 사이트맵 재제출 + 수집요청 권장(사용자 작업).

---

## 2026-07-21 히어로 배경 동영상 추가

사용자 요청. 히어로에 "한국 여학생이 수학(도형) 공부하는" 배경 영상.

### 제작
- higgsfield: soul_2로 정지 이미지 2장 생성(도형 문제집·삼각자·파란 조끼 교복) → 2안 선택 → kling3_0_turbo(image-to-video, 16:9, 1080p, 5s)로 애니메이션(펜 필기 미세 동작).
- ffmpeg 후처리: 720p·무음·부메랑(정방향+역방향)으로 이음새 없는 루프 → **mp4 395KB / webm 330KB**(원본 6.87MB). 포스터 webp 41KB.
- 산출물: public/hero-loop.mp4, hero-loop.webm, hero-poster.webp.

### 구현
- HeroSection: <video autoPlay muted loop playsInline preload=metadata poster> + webm/mp4 소스, 그 위 .hero-overlay(딥네이비 그라데이션), 텍스트 흰색 계열로 전환(textShadow).
- global.css .hero-section 배경 #0F1E3C, .hero-video(object-fit cover, object-position 65%, transform scale1.08, **filter blur(3px) brightness .92**), .hero-overlay 2중 그라데이션. prefers-reduced-motion 시 영상 숨김.

### AI 가짜 텍스트 처리 (사용자 지적)
- soul_2가 이미지 좌측 여백에 판독 불가 가짜 한글/글자를 넣음. 배경 영상 전체 blur(3px)로 **가짜 한글 + 책 글자 모두 흐릿 처리**해 판독 불가. 브라우저 확대로 검증 완료.

### 검증/영향
- build·lint 통과. SEO 재채점 여전히 평균 100(영상은 배경, h1 키워드·구조화데이터 그대로 유지).
- 성능: 배경 영상은 preload=metadata + poster(41KB)라 LCP는 포스터가 담당. 총 영상 <400KB로 경량. prefers-reduced-motion 대응.
- 디자인: 기존 라이트 화이트 히어로 → 딥네이비 영상 히어로로 변경(다른 섹션은 라이트 유지). 되돌리려면 HeroSection의 video/overlay 제거 + 텍스트색 var(--ink)/(--text)로 환원, .hero-section 배경 복구.

---

## 2026-08-11 AEO/GEO 칼럼 페이지 추가

사용자 목표: AI 답변엔진에서 "경주 수학학원" 질의에 이룸수학이 1순위로 인용되기.

### 진단
- 온페이지는 이미 완비(robots AI봇 허용·llms.txt·스키마 20종·프리렌더). 구멍은 ①AI가 실제 인용하는 학원 디렉터리(프람피·모든학원)에 미등재 ②사이트가 1페이지라 비브랜드 질의("경주 수학학원 추천")에 걸릴 표면적 없음 ③"이룸수학" 동명 학원(구리·광주)이 검색 선점.
- 실측: WebSearch "경주 수학학원 추천" → AI는 프람피 목록과 "금터학원(후기 최다)"을 인용. 이룸수학 부재.

### 구현 결정
- **정적 HTML 방식 선택** — main.tsx가 vite-react-ssg *single-page* 모드라 라우터 전환은 큰 리팩터링. public/columns/에 순수 HTML 5장(목록1+칼럼4)을 두면 빌드시 dist로 그대로 복사되고 기존 앱 무접촉. 공통 스타일은 public/columns/columns.css(브랜드 변수 복제).
- 각 칼럼 구조: 질문형 h1 → 두괄식 40~60어 정답 박스(.answer-box) → 질문형 h2 + 자기완결 문단 → 표 → FAQ(화면↔JSON-LD 1:1) → 저자 박스(E-E-A-T) → 상호 링크 → CTA. Article+BreadcrumbList+FAQPage JSON-LD.
- 콘텐츠 원칙(규제 업종): 과장·단정·타학원 비방 금지. 통계는 자체 공개 데이터(수강료 20/30/40, 최대5명, 경력 20년, 학교 목록, 합격 사례)만 사용. 시장 평균 등 검증 불가 수치는 헤지 표현으로만.
- 크롤 경로: 홈 Footer에 칼럼 <a href> 5개 추가(버튼 아님, 표준 앵커). sitemap 6 URL, llms.txt에 칼럼 섹션.

### 유지보수
- 칼럼 수정 시 dateModified(스키마+화면 "최종 업데이트")를 함께 갱신할 것 — GEO 신선도 신호.
- 칼럼 추가 시: public/columns/<slug>/index.html + sitemap + llms.txt + Footer 링크 + /columns/ 목록 카드 5곳 갱신.
- 수강료 변경 시 칼럼 3곳(guide·cost·tutoring-vs-academy)의 가격 표기도 갱신 필요(programs.ts·index.html Offer와 함께).

---

## 2026-08-12 AEO 2차 조치 + 구글 미색인 발견

### 발견 (실측)
- **구글·빙 계열 검색에 iroommath.com 완전 부재** — "이룸수학 황성동"·"iroommath.com" 질의 모두 미노출. index.html에 google-site-verification 태그 없음 = GSC 미등록 추정. 글로벌 AI(ChatGPT·Perplexity·Gemini)는 구글·빙 색인 기반이라 이게 GEO의 최우선 관문.
- 네이버는 반대로 양호: webkr "경주 수학학원" 2위(iroommath.com), 브랜드 질의 1위.
- 프람피 상세 페이지(9es30yk)는 옛 데이터(용강동 주소·구 수강료·리뷰0) — 신규 등록 아닌 claim+수정이 할 일. 학원비알리미(smileus)는 최신 정확(URL 슬러그 "올리브일품배쌤수학교습소" = 교육청 구 등록명 흔적).

### 적용
- rss.xml에 칼럼 4편 item 추가(맨 앞), lastBuildDate 2026-08-11로 갱신 — 네이버 RSS 제출용.
- BlogSection 하단에 "학부모를 위한 수학 칼럼" 박스(내부 <a href> 4개) — 칼럼이 푸터에만 있으면 크롤 우선순위 낮아 본문 노출 추가. 홈 프리렌더에 칼럼 링크 총 9개 확인.

### 사용자 안내한 후속(계정 필요해서 사용자 몫)
- GSC 도메인 속성 등록(TXT값 주면 Cloudflare API로 내가 등록 가능 — iroommath.com zone 있음), Bing Webmaster Tools, 구글 비즈니스 프로필(구글 지도), 당근 비즈프로필, 프람피 claim.


---

## 2026-09-02 호객꾼 설치 — 상담 챗봇 "이룸쌤"

사용자 요청: "호객꾼 설치해" + "이름·전번 남기게 하고, 남기면 솔라피로 01048126947에 챗봇 대화 내용 등
모든 정보를 요약해서 문자로. 챗봇은 사이트 내용을 완벽히 아는 최고의 수학학원 상담교사로."

### 발견한 문제 (설치보다 먼저 고쳐야 했던 것)
- **홈 "온라인 상담 신청" 폼이 가짜였다.** ContactSection의 handleSubmit이 `setFormSent(true)`만 하고
  어디로도 전송하지 않았다. 그 폼으로 남긴 학부모 연락처는 전부 사라졌다. 사용자 확인 후 같이 고쳤다.
- **개인정보처리방침이 사이트에 아예 없었다.** 이름·전화번호를 받으면서 방침이 없는 상태였다.

### 결정 사항과 근거

**1. 캐릭터 — 이룸쌤, 30대 여성 상담실장 (사용자 선택)**
- 후보 3안(이룸쌤 30대 상담실장 / 수아쌤 20대 / 지현쌤 40대 베테랑) 중 사용자가 1안 선택.
- 브랜드명이 대화마다 노출되는 이점. 말투는 "차분하고 또박또박한 존댓말".
- 이미지: higgsfield nano_banana_pro로 기본 1장 → image_references로 표정 4종 파생(동일 인물 유지).
  일러스트(한국 웹툰풍)이며 실존 인물 사진이 아니다 — 초상권 문제 없음. 총 10크레딧.
  idle 영상은 kling3_0_turbo 5초 → ffmpeg 부메랑 루프(84KB). 크롭 `crop=1500:1500:146:60`로
  얼굴이 원형 아바타에 꽉 차게 잡았다(초기 크롭은 얼굴이 작아 존재감이 없었다).
- 표정 5종: base / empathy / explain / calm / cheer. **긴급(urgent)은 두지 않았다** — 학원 도메인엔
  긴급 프로토콜이 없다. 대신 자해·자살 암시는 서버 정규식으로 잡아 calm 표정 + 109·1388 안내를 강제한다.

**2. 문자에 대화 전문을 싣는다 (스킬 기본값에서 의도적으로 이탈)**
- 스킬 정본(스토킹119)은 "문자는 간단 알림만, 전문은 중앙 접수함에". 이번엔 중앙 접수함을 붙이지
  않기로 했으므로(사용자 선택) **문자가 유일한 기록**이다. 따라서 문자에 요약 + 전문을 모두 싣는다.
- LMS 2,000바이트 상한에 맞춰 `fitToLms()`로 뒤를 자르고, 잘렸다는 사실을 본문에 남긴다.
- 요약은 접수 응답 **전에** 동기로 만든다(waitUntil로 빼지 않는다) — 문자가 유일 채널이라
  "보냈다고 응답했는데 실패"를 만들 수 없기 때문. 요약 실패 시 손님 발언만 뽑는 기계적 요약으로 대체.

**3. 대화 전달을 "선택 동의"가 아니라 "필수 동의 항목"으로 (스킬 기본값에서 이탈)**
- 스킬은 민감정보 때문에 별도 체크(기본 해제)를 요구한다. 학원 상담 대화는 법정 민감정보가 아니고,
  대화 내용 자체가 곧 상담 신청의 내용이라 **같은 목적의 수집 항목**으로 보는 것이 정확하다.
- 그래서 동의 문구에 "성함·연락처와 이룸쌤과 나눈 대화 내용"을 명시하고 필수 동의 하나로 받는다.
  선택 체크로 두면 대부분 체크하지 않아 원장님이 아무것도 못 받는다(사용자 요구가 무력화된다).

**4. 원페이지 사이트라 라우트가 없다 → 섹션 IntersectionObserver**
- 정본 위젯은 react-router의 경로 변화로 화면 안내를 띄운다. 이 사이트는 단일 라우트라
  `rootMargin: -40% 0 -40%` 관찰자로 화면 가운데 띠에 들어온 섹션을 잡아 안내한다.
  쿨다운 키는 섹션 id, 2분. 끄기 스위치는 두지 않는다(호객꾼 원칙).
- 안내 대상 섹션: about, program, system, results, blog, faq, contact.

**5. 클릭 가로채기 함정을 처음부터 반영**
- 정본 jian.css에는 `.jian-dock { pointer-events }` 처리가 **없다**(부산회생프로 사고 이후 문서에만 남음).
  iroom.css에는 `.iroom-dock { pointer-events: none } / .iroom-dock > * { pointer-events: auto }`를
  처음부터 넣었다. 브라우저에서 elementFromPoint로 검증 — 말풍선·아바타는 위젯이 받고,
  아바타 왼쪽 빈 영역은 페이지(hero-overlay)가 받는다.
- 도크 위치는 `bottom: 84px` — 기존 하단 고정 CTA 바(약 62px, z-index 90) 위. 패널은 z-index 96.

**6. 엔진**
- Claude `claude-sonnet-5`(ANTHROPIC_API_KEY 있을 때) → 실패 시 Workers AI `@cf/openai/gpt-oss-120b`.
  키는 스토킹119(ibyeol119)에서 쓰던 것과 동일한 계정 키를 재사용.
- 가드: 복붙 반복(bigram Dice > 0.6 재생성) / 퇴행 감지 / 대화창 전화번호 감지 / 자해 감지 /
  단정 표현 치환(sanitize) / IP 레이트리밋 / referer 화이트리스트.

**7. 학교별 출제 경향 환각 차단 (검증 중 발견해 프롬프트 보강)**
- 초기 프롬프트로 돌렸더니 "경주고는 서술형 비중이 꽤 있어서…"처럼 **자료에 없는 학교별 출제 분석을
  지어냈다.** 학원 신뢰를 직접 깎는 유형이라 프롬프트에 명시적 금지를 추가했다:
  "특정 학교의 출제 경향·서술형 비중·난이도·평균 점수를 지어내지 않는다. '그 학교는 원장님이 기출을
  계속 분석해 오신 곳이에요' 정도까지만." 재검증에서 안전한 표현으로 바뀐 것을 확인.

### 실사고 — 테스트 문자 2통이 원장님께 발송됨
- 검증용 문자가 원장님 번호로 가지 않도록 `.dev.vars`의 ALERT_TO_PHONE을 대표님 번호로 바꿨는데,
  **`wrangler pages dev`는 시작 시점의 .dev.vars를 계속 쓴다.** 파일만 고치고 실행 중인 서버에
  요청을 보내 010-4812-6947로 2통(00:41, 00:43)이 실제 발송됐다.
- 교훈: **.dev.vars를 고쳤으면 반드시 서버를 재시작하고, 재시작본에 요청이 가는지 먼저 확인할 것.**
  실발송을 유발하는 테스트는 "지금 이 서버가 어느 번호를 들고 있는지"를 발송 없는 방법으로
  (예: 수신번호를 비워 502가 나는지) 먼저 확인한 뒤 실행한다.
- 프로덕션/프리뷰 환경변수를 **분리**해 같은 사고를 구조적으로 막았다 —
  production ALERT_TO_PHONE = 01048126947(원장님), **preview = 01026085099(대표님)**.

### 배포 설정 (Cloudflare Pages `baesuyeon`)
- production_branch `main`, compatibility_date 2026-07-24, `AI` 바인딩(Workers AI).
- 시크릿 5종(ANTHROPIC_API_KEY / SOLAPI_API_KEY / SOLAPI_API_SECRET / SOLAPI_SENDER / ALERT_TO_PHONE)을
  Pages API PATCH로 등록(wrangler OAuth는 죽어 있어 `CLOUDFLARE_API_TOKEN` 환경변수 사용).
- `wrangler pages dev`는 로컬 wrangler 바이너리가 지원하는 compatibility date까지만 뜬다(2026-05-07).

### 유지보수 주의
- `functions/api/chat.ts`는 `src/data/{constants,programs,faq}.ts`를 **직접 import**한다.
  수강료·수업시간·FAQ·학교 목록을 고치면 챗봇 지식도 자동으로 따라온다. 프롬프트를 따로 고치지 말 것.
- 대화 이력은 sessionStorage(`iroom:msgs`), 접수 실패분은 localStorage(`iroom:outbox`, 최대 7일·5건).
  서버는 대화를 저장하지 않는다.
- 개인정보처리방침(`public/privacy/index.html`)의 위탁표에 솔라피·Cloudflare·Anthropic·네이버가 적혀 있다.
  엔진이나 발송사를 바꾸면 이 표와 시행일을 함께 고칠 것.
- 칼럼 페이지(`/columns/*`)는 순수 정적 HTML이라 **이룸쌤이 없다.** AI 검색 유입이 칼럼으로 들어오면
  호객꾼을 못 만난다 — 붙이려면 별도 바닐라 JS 위젯이 필요하다(미착수).

### 2026-09-02 (같은 날 보완) 폰에서 버튼 가림 해소 + 축소 버튼

사용자 지적: "폰으로 볼때 버튼이 안가리도록 하고 축소버튼도 만들면 좋겠다."

**실측(puppeteer 390x844, `scratchpad/mobilecheck.cjs`)으로 확인한 것** — 클릭 가로채기는 없었지만
말풍선과 아바타가 **눈으로도 버튼을 덮고 있었다**. pointer-events 처리는 "빈 영역"만 통과시키지,
말풍선 자체가 덮은 자리는 여전히 못 누른다. 실측 결과:
- 상담신청 구간: 말풍선이 "지금 바로 전화 상담 010-4812-6947" 버튼을 **5/5 지점 전부** 덮음
- 히어로: "무료 상담 신청"·"전화 상담" 버튼을 5/5 덮음
- 태블릿(768) 대화창 열림: 화면 아래 고정 CTA 바의 전화·카카오톡을 덮음

**적용한 다섯 가지**
1. **말풍선 자동 접힘** — 뜬 뒤 `min(20초, 8초 + 글자수*45ms)` 지나면 스스로 접힌다.
   정본 스킬 문서에 "12~22초 뒤 접힘"이라 적혀 있는데 정본 코드(JianChat)에는 그 타이머가 없다.
   이번에 새로 넣었다.
2. **축소 버튼 2개** — 말풍선 우상단 `⌄`(말풍선만 접음), 대화창 헤더 `⌄`(대화는 남기고 아바타로 축소).
   대화창 버튼은 원래 `×`였는데 "닫으면 대화가 날아간다"고 오해할 수 있어 셰브론+`title`로 바꿨다.
   ⚠ 이건 스킬이 금지하는 "끄기 스위치"가 아니다 — 캐릭터를 잠재우지 않고, 다음 화면에서 다시 말을 건다.
3. **폰에서는 첫 화면(히어로)에서 말풍선을 띄우지 않는다** (`max-width:560px`). 아바타만 먼저 나오고,
   손님이 아래로 내려가 큰 버튼이 없는 구간(소개·프로그램·학습시스템·성과·FAQ)에 닿으면 그때 말을 건다.
   데스크톱은 공간이 있어 기존대로 바로 인사한다.
4. **상담신청 구간에서는 위젯 전체가 비킨다** (`nearContact`, IntersectionObserver).
   그 화면의 전화·카카오톡·폼이 전환의 마지막 관문이라 캐릭터가 앉으면 안 된다.
   이 사이트의 하단 고정 CTA 바가 같은 구간에서 숨는 것과 같은 원칙이다.
5. **대화창이 열리면 하단 고정 CTA 바를 내린다** (`body.iroom-chat-open`). 대화창 안에 전화·상담
   버튼이 이미 있으므로 손님이 잃는 것은 없다.
- 곁들여: 폰 아바타 106→92px, `right:10px`, `bottom: calc(84px + safe-area-inset-bottom)`,
  말풍선 폭 330px.

**검증** — `mobilecheck.cjs`로 390x844 · 768x1024 · 1440x900 세 폭 × 7개 상태(홈·소개·프로그램·성과·
상담신청·대화창열림·접은뒤)를 훑어 **가려진 버튼 0건**. 이 스크립트는 버튼마다 5개 지점을
`elementFromPoint`로 찍어 위젯이 덮은 비율을 센다 — 위젯을 고칠 때마다 다시 돌릴 것.

---

## 2026-09-03 접수내역 점검 → 학점나비 프로모 모달 제거

사용자 요청: "호객꾼 설치이후 접수내역 정리해" → 솔라피 발송 이력을 조회해 실제 접수 0건(설치 당일
새벽 검증용 테스트 5건뿐)임을 확인해 보고. 이어서 "진행해"로 실제 화면 점검 지시.

### 발견 (라이브 사이트 크롬 자동화로 확인)
- iroommath.com 접속 시 0.9초 뒤 **PromoModal**(학점나비 교차홍보, z-index 1000, 전체화면 덮개)이
  뜬다. "오늘 하루 보지 않기"를 누르지 않으면 **24시간마다 재노출**. 이 모달이 떠 있는 동안 이룸수학
  본문도 이룸쌤 아바타도 전혀 보이지 않는다 — checklist.md에 "사용자 판단 필요"로 남아 있던 항목을
  실측으로 재확인.
- 이룸쌤 위젯 자체는 정상 — 아바타 클릭 시 인사말+빠른답변 버튼 정상 노출. 홈 섹션 자동 인사는
  섹션 관찰자(about/program/system/...) 진입 시에만 뜨고 히어로엔 트리거가 없다(기존 설계,
  버그 아님 — 재확인 중 sectionIntro 목록에 hero가 없는 걸 확인했을 뿐).
- 네이버 광고: 설치 후(09-02~09-03) 노출 901 / 클릭 4 / 광고비 306원. 파워링크 클릭은 0. 지역
  검색량 자체가 월 350회 수준(기존 알려진 사실)이라 이 정도 트래픽 부족은 새로운 문제가 아님.

### 결정 — 모달 완전 제거 (사용자 선택, AskUserQuestion 4지선다 중 "없앤다")
- `App.tsx`에서 `<PromoModal>` 렌더링과 import 제거, `PromoModal.tsx` 파일 삭제(다른 곳에서
  참조 없음 확인). `public/hakjum-promo.png`는 다른 참조가 없어도 이미지 자산이라 남겨둠(필요 시
  수동 삭제).
- 학점나비 교차홍보 자체를 포기하는 결정이 아니라, "이룸수학 상담 유입"이라는 이번 설치 목적과
  정면충돌하는 시점(첫 화면 전체 차단)이 문제였다는 게 사용자 판단.

### 검증
- `npm run lint` / `npm run build` 통과. `dist/index.html`에 "학점나비"·"hakjum-promo" 문자열
  0건 확인.
- Cloudflare Pages `baesuyeon` 프로젝트로 배포(`wrangler pages deploy dist --branch main`),
  API로 `production_branch=main` 및 `latest_deployment.environment=production` 확인(§15-3
  절차 준수 — 브랜치 불일치로 프리뷰에만 올라가는 사고 방지).
- iroommath.com 재접속으로 최종 확인 — 모달 없이 바로 히어로 노출, 이룸쌤 말풍선 자동 등장.

### 유지보수
- 학점나비 교차홍보를 다른 방식(예: 상담 완료 후 안내, 작은 배너)으로 재개하고 싶으면 새로
  설계할 것 — 이번에 지운 PromoModal.tsx는 git 이력에 남아 있다.

---

## 2026-09-03 "실제 학부모처럼" 전수 점검

사용자 요청으로 크롬 자동화로 홈 전체를 스크롤하며 점검. 발견 3건 중 실제 버그는 1건뿐.

- **[수정·배포 완료]** `results.ts`의 4번째 성적 사례 `name: "경주고 학생"` → 템플릿이 `{name} 학생`으로
  렌더링해 "경주고 학생 학생" 중복 표시. `name: "경주고"`로 수정.
- **[오판, 조치 없음]** 소개 사진이 남성이라 "배수연 선생님"과 안 맞는다고 판단해 사용자에게 확인
  질문 → **배수연 원장은 실제 남성**(사용자 확인). 이름만 보고 여성으로 추정한 내 착각이었다.
  메모리 `iroommath-owner-gender`에 기록해 재발 방지.
- **[오판, 조치 없음]** 인스타그램 섹션(공식 embed.js 위젯) 3개가 자동화 브라우저에서 빈 흰 박스로
  렌더링됐으나, **사용자가 실제 기기에서 확인한 결과 정상 노출**(2026-09-03). 자동화 크롬 환경의
  확장 프로그램(예: 콘솔에 잡힌 "Grabbit" 링크스캐너)이나 third-party 리소스 제약 때문으로 추정 —
  실제 방문자 경험과는 무관. **다음에 이 사이트를 크롬 자동화로 점검할 때 인스타그램 섹션이 빈
  박스로 보여도 바로 버그로 단정하지 말고, 이 항목부터 의심할 것.**
- 그 외 확인한 것: FAQ 아코디언 정상, 칼럼 페이지(`/columns/...`) 정상 로드, 챗봇은 모순 입력
  ("중2"라 해놓고 "경주고" 언급)에 지어내지 않고 되물음 — 정상.

---

## 2026-09-04 자체 채점 스크립트를 넘어선 추가 점검

사용자 요청: "기타 seo geo aeo 점수를 최고로 끌어 올려줘". `scripts/seo-score.mjs`(자체 제작 기준)는
이미 100/100/100이라, 그 기준 바깥의 실제 신호들(구글 리치결과 검증기·GSC·성능·링크 무결성)을 점검.

### 시도했지만 막힌 것
- **PageSpeed Insights**: 웹 UI(pagespeed.web.dev)는 60초 넘게 "분석 실행 중"에서 멈춤(재현
  안 될 수도 있음, 이 세션 자동화 환경 특성일 가능성). 공식 API(pagespeedonline.googleapis.com)는
  **키 없이 쓰는 공용 할당량이 이미 소진**(HTTP 429, "Queries per day" 초과) — 이 환경에서 이미
  다른 용도로 많이 썼을 가능성. **API 키 발급하면 재시도 가능**(Google Cloud Console, 무료 티어
  있음) — 지금은 안 함.
- **네이버 서치어드바이저**(searchadvisor.naver.com): 이 세션의 크롬 자동화 안전정책에 막혀
  접속 자체가 차단됨("This site is not allowed due to safety restrictions"). 대표님이 직접
  브라우저로 확인해야 함.

### 실제로 발견·수정한 것
1. **구글 리치결과 테스트**(search.google.com/test/rich-results)로 홈 구조화 데이터를 실제
   검증 — 유효 항목 9개, 오류 0개였지만 EducationalOrganization과 LocalBusiness 두 블록에
   `image` 필드 누락(선택 항목이지만 채우면 완전) 발견 → `index.html` 두 블록에
   `"image": "https://iroommath.com/og-image.jpg"` 추가.
2. **캐시 헤더** — 빌드 해시가 파일명에 붙는 `/assets/*`(JS·CSS)가 4시간(`max-age=14400`)만
   캐시되고 있었음. 해시 파일은 내용이 바뀌면 파일명도 바뀌므로 영구 캐시해도 안전 →
   `public/_headers` 신설, `/assets/*`는 `max-age=31536000, immutable`, 수동 교체될 수 있는
   미디어(webp/jpg/png/mp4/webm)는 `max-age=604800, must-revalidate`로 분리. 배포 후 실제
   헤더 반영 확인.
3. **GSC 색인 현황 점검** — 색인 6/미색인 3, 미색인 사유는 전부 정상(리디렉션 페이지 2 +
   표준 태그가 있는 대체 페이지 1) — 실제 문제 아님. 알림함의 "새로운 이유로 색인 안 됨"
   메시지(2026-07-28)도 같은 두 사유였음, 확인만 하면 되는 것.
4. **신규 칼럼(jungdeung-naesin-gichul) 색인 생성 요청** — GSC "URL 검사"에서 직접 요청,
   "색인 생성 요청됨" 확인. (IndexNow는 구글에 안 감 — 빙·네이버·얀덱스 전용이라는 걸
   다시 확인. 구글은 이 수동 요청이나 자연 크롤이 유일한 경로.)
5. **사이트 전체 링크·이미지 무결성 검사** — 홈+칼럼6+privacy 전 페이지의 내부 href/src
   22개를 curl로 전수 확인, 전부 200. favicon·manifest.json·robots.txt·sitemap.xml·og-image도
   전부 200.

### 결론
자체 채점 기준(100/100/100)을 넘어선 범위에서 실제로 고칠 것은 2건(image 필드, 캐시 헤더)뿐이었고
둘 다 수정·배포·검증 완료. 나머지는 전부 이미 정상이었거나(GSC, 링크 무결성) 이 세션 환경의
제약으로 확인만 못 한 것(PSI 할당량, 네이버 서치어드바이저 접속 차단) — 사이트 결함이 아님.

---

## 2026-09-03 SEO/AEO/GEO 루프엔지니어링 (목표: 3영역 각 97점 이상)

사용자 요청: "seo aeo geo 모든 영역에서 100점만점에 97점 이상 되게 루프엔지니어링."
2026-07-21에 임시 스크립트로 100점을 찍은 적이 있으나 scratchpad(세션 임시폴더)에 있어 사라짐 →
`scripts/seo-score.mjs`로 재작성해 프로젝트에 영구 보관(재사용 목적, `scripts/mobilecheck.cjs`와 같은 패턴).

### 채점 방식
- dist 빌드 + public 정적 파일(robots.txt·sitemap.xml·llms.txt)을 읽어 SEO/AEO/GEO 3영역을
  각각 가중치 합 100점으로 채점. 두 전역 가이드(NAVER_SEO_최적화_가이드.md,
  SEO_GEO_AEO_최적화_가이드.md)의 체크리스트를 기준으로 항목을 설계했다.
- `npm run build && node scripts/seo-score.mjs`로 실행. 셋 다 97점 이상이면 exit 0.

### 기준점 → 반복 수정 → 최종
1차 채점: **SEO 95.6 / AEO 56.2 / GEO 100.0**. AEO가 낮게 나온 원인을 파헤치니 실제 사이트
문제가 아니라 **스코어러 자체의 버그 2건**이었다:
- `@graph`로 묶인 JSON-LD(Article+BreadcrumbList+FAQPage 한 script)에서 최상위 `@type`만
  찾아 FAQPage를 놓침 → `flattenLd()` 헬퍼로 `@graph` 펼치도록 수정.
- FAQ 질문이 홈은 h3(요약 안), 칼럼은 h2에 있는데 h2만 검사 → h2+h3 통합 검사로 수정.
- (2차 수정) `<ul style="...">`처럼 속성이 붙으면 `/<ul>/` 정규식이 매칭 못 함 → `/<ul[ >]/`로 수정.

수정 후 재채점에서 **진짜 남은 문제 두 종류**를 발견:
1. **칼럼 4편 전부에서 화면 "자주 묻는 질문"과 FAQPage 스키마가 어긋나 있었다.** 스키마는
   4문항인데 화면엔 다른 3문항(일부만 겹치거나 tutoring-vs-academy는 0/4 완전 불일치)만
   보였다. 이건 실제로 심각한 문제다 — 화면에 없는 스키마 내용은 구글 FAQ 리치결과 정책
   위반이라 리치결과 자격을 잃을 수 있다(전역 가이드가 명시적으로 경고하는 항목, 2026-07-21
   메인 페이지에서 한 번 겪었던 것과 같은 유형의 사고가 칼럼에서 재발한 것).
   → 4편 전부 화면 FAQ를 스키마의 4문항·답변으로 교체해 1:1 동기화.
2. 홈 프로그램 섹션의 체크리스트(✓ 문구 나열)가 순수 `<div>`라 시맨틱 리스트가 아니었다
   → `<ul><li>`로 전환(로컬 프리뷰로 시각 변화 없음 확인).
- 페이지 전체(홈 WebPage, 칼럼 4편 Article, sitemap 6 URL, llms.txt)의 dateModified/lastmod를
  전부 2026-09-03으로 갱신 — 실제로 콘텐츠가 바뀐 날짜라 정직한 갱신이다.

최종 채점: **SEO 100 / AEO 100 / GEO 100.**

### 배포
- `npm run build` → 로컬 `vite preview`로 ProgramSection ul/li 전환 시각 확인 →
  `wrangler pages deploy` → Cloudflare API로 `environment: production` 확인 →
  `node C:\Users\jeonw\tools\indexnow\indexnow.mjs iroommath.com`로 6 URL 통지
  (네이버·IndexNow 공용 둘 다 HTTP 200). PowerShell 프로필의 `indexnow` 함수가 이 세션(Bash)
  에선 안 잡혀 스크립트 경로를 직접 node로 호출했다.

### 유지보수
- `scripts/seo-score.mjs`는 일회성이 아니라 **재사용 도구**다. 콘텐츠를 고칠 때마다
  `npm run build && node scripts/seo-score.mjs`로 재채점할 것.
- FAQPage 스키마를 만들 때는 **반드시 화면 FAQ 섹션 문구를 스키마와 똑같이** 쓸 것 — 칼럼
  템플릿을 새로 만들 때 손으로 다르게 요약해 쓰다가 이번 같은 불일치가 또 생길 수 있다.
- dateModified는 실제 콘텐츠 변경이 있을 때만 갱신할 것 — 점수를 위해 날짜만 바꾸는 것은
  GEO 신선도 신호를 거짓으로 만드는 것이라 하지 말 것.

## 2026-10-28 광고 클릭 학부모 QA 수정 (179fde5, 배포 f7543985 production)
- 기준선: 다른 도구의 홈 개편·칼럼 정적 빌드가 미커밋인 채 운영에 있어 3834ce9로 먼저 묶음(.gjc/는 .git/info/exclude로 로컬 제외).
- 칼럼 "상담 신청"(/#contact)이 홈 중간 후기에 떨어지던 문제(측정: 도착 18,255px, 양식은 5,035px 아래) — App.tsx에서 ResizeObserver로 높이 변화마다 다시 맞춤, wheel·touchstart·keydown·pointerdown·6초에 멈춤, behavior instant(html smooth 때문).
- 칼럼 6곳 고정 상담 막대는 scripts/build-content-pages.mjs가 원문 HTML에 삽입(간격 div 포함, privacy 제외).
- 전화 custom001·카톡 custom002를 wcs.trans로(watchContactClicks, 홈·칼럼 공용). 양식 전환 wcs.cnv('2')는 그대로.
- 검증: build·eslint 통과, 로컬·운영 puppeteer 측정 PASS(막대 46px, 양식 도착, 전환 기록, 1024/1180/390 푸터 안 가림). 독립 검토(별도 에이전트, codex 패킷은 참조 탐색 상한으로 incomplete) 지적 5건 반영.
- QA 보고서: C:\Users\jeonw\.antigravity\이룸수학학원\qa-20261028\QA보고_광고클릭학부모_20261028.md
- 남은 것: 합격 실적 문구 근거 확인(대표), 실제 접수 끝까지 시험(원장님 문자 감), 광고주센터에 custom001·002 사용자정의 전환 등록 여부.

## 2026-10-28 주간 칼럼 6편째 — 수학 시험 실수 줄이는 법 (/columns/math-careless-mistakes/)
- 근거 검색어: ad-keywords/검색어_20260910-1004.json(9/10~10/4) 중 인명·학원명 제외 일반 의도 1위 "수학실수" 50회 + "수학+실수" 8회 = 58회. 기존 5편과 안 겹침, 2학기 기말 직전이라 시기 맞음.
- 차순위 후보(다음 주제용): "경주에있는고등학교" 75·"경주에있는중학교" 22·"경주고입결" 6(학교 목록·입결은 검증된 사실 출처 확보 뒤에만), "수학학원상담시질문" 9, "경주예비중" 3·"경주초등학원" 11(겨울방학 예비중 주제).
- 학교별 경향·학생 사례 없이 일반 원칙과 사이트 기존 사실(반당 최대 5명, 실수 추적 관리, 수강료)만 사용.
- sitemap lastmod는 실제로 내용이 바뀐 홈(칼럼 박스)·/columns/·새 URL만 2026-10-28로. 나머지 칼럼은 그대로.
- 검증: eslint·build 통과, seo-score SEO/AEO/GEO 각 100점.
