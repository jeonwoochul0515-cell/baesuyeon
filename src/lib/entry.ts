// 방문자 유입 경로 판별 — 이룸쌤의 첫인사를 "어떤 길로 왔는지"에 맞추기 위한 클라이언트 전용 모듈.
// 이 사이트에는 별도 attribution 스크립트가 없으므로 주소창 파라미터와 리퍼러를 직접 읽고,
// 탭 세션에 저장해 둔다(스크롤·새로고침으로 파라미터가 사라져도 첫인사가 흔들리지 않게).
export interface Entry {
  kind: 'ad' | 'search' | 'sns' | 'blog' | 'kakao' | 'pwa' | 'direct';
  query?: string; // 광고 클릭 시 방문자가 실제로 검색한 말(n_query) 또는 입찰 키워드
  via?: string; // 네이버·구글·다음·인스타그램 등
}

/** 접수 문자에 함께 실을 유입 정보 원본 */
export interface Attr {
  n_query?: string;
  n_keyword?: string;
  utm_source?: string;
  utm_campaign?: string;
  ref?: string;
  landing?: string;
}

const KEY_ENTRY = 'iroom:entry';
const KEY_ATTR = 'iroom:attr';

const AD_PARAMS = ['n_query', 'n_keyword', 'n_media', 'utm_source', 'utm_campaign', 'utm_medium', 'gclid', 'fbclid'];

function readParams(): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    const q = new URLSearchParams(window.location.search);
    for (const k of AD_PARAMS) {
      const v = q.get(k);
      if (v) out[k] = v.slice(0, 120);
    }
  } catch {
    /* 파라미터를 못 읽으면 리퍼러만으로 판단한다 */
  }
  return out;
}

// 인사에 되읽어 줘도 안전한 검색어만 통과 — 너무 길거나 전화번호 같은 건 버린다
function safeQuery(q: string | undefined): string | undefined {
  const s = (q || '').replace(/\+/g, ' ').trim();
  if (s.length < 2 || s.length > 20) return undefined;
  if (/\d{7,}/.test(s)) return undefined;
  return s;
}

function detect(p: Record<string, string>, ref: string): Entry {
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true;
  if (standalone) return { kind: 'pwa' };

  if (p.n_query || p.n_keyword)
    return { kind: 'ad', via: '네이버', query: safeQuery(p.n_query) || safeQuery(p.n_keyword) };
  const utm = (p.utm_source || '').toLowerCase();
  if (p.fbclid || /insta|facebook|meta|^ig$|^fb$/.test(utm))
    return { kind: 'sns', via: /insta|^ig$/.test(utm) ? '인스타그램' : 'SNS' };
  if (p.gclid) return { kind: 'search', via: '구글' };

  const host = (() => {
    try {
      return new URL(ref).hostname;
    } catch {
      return '';
    }
  })();
  if (/blog\.naver\.com|tistory\.com|brunch\.co\.kr/.test(host)) return { kind: 'blog', via: '블로그' };
  if (/search\.naver|(^|\.)naver\.com/.test(host)) return { kind: 'search', via: '네이버' };
  if (/google\./.test(host)) return { kind: 'search', via: '구글' };
  if (/daum\.net/.test(host)) return { kind: 'search', via: '다음' };
  if (/instagram\.com/.test(host)) return { kind: 'sns', via: '인스타그램' };
  if (/facebook\.com|fb\.com/.test(host)) return { kind: 'sns', via: '페이스북' };
  if (/kakao/.test(host)) return { kind: 'kakao' };
  if (/chatgpt|perplexity|claude\.ai|gemini|copilot/.test(host)) return { kind: 'search', via: 'AI 검색' };
  if (host && host !== window.location.hostname) return { kind: 'search' };
  return { kind: 'direct' };
}

/** 탭 세션당 한 번만 판별해 고정한다 */
export function getEntry(): Entry {
  try {
    const cached = sessionStorage.getItem(KEY_ENTRY);
    if (cached) return JSON.parse(cached) as Entry;
  } catch {
    /* 못 읽으면 새로 판별 */
  }
  const p = readParams();
  const ref = document.referrer || '';
  const e = detect(p, ref);
  // 같은 사이트 안에서 넘어온 주소는 유입 경로가 아니다 — 문자에 자기 주소가 뜨지 않게 버린다
  const external = ref && !ref.includes(window.location.hostname) ? ref.slice(0, 200) : undefined;
  const attr: Attr = {
    n_query: p.n_query,
    n_keyword: p.n_keyword,
    utm_source: p.utm_source,
    utm_campaign: p.utm_campaign,
    ref: external,
    landing: (window.location.pathname + window.location.hash).slice(0, 100),
  };
  try {
    sessionStorage.setItem(KEY_ENTRY, JSON.stringify(e));
    sessionStorage.setItem(KEY_ATTR, JSON.stringify(attr));
  } catch {
    /* 저장 실패는 무시 */
  }
  return e;
}

/** 접수 시 문자에 함께 실을 유입 정보 */
export function getAttr(): Attr | null {
  try {
    const raw = sessionStorage.getItem(KEY_ATTR);
    return raw ? (JSON.parse(raw) as Attr) : null;
  } catch {
    return null;
  }
}

/** 지금 학원에서 바로 상담을 받기 어려운 시간인지 — 화요일 휴무, 10~21시 운영 기준 */
export function officeOpenNow(now = new Date()): boolean {
  const day = now.getDay(); // 0=일
  if (day === 2) return false; // 화요일 휴무
  const h = now.getHours();
  return h >= 10 && h < 21;
}
