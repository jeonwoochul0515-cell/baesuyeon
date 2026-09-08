// 네이버 검색광고 전환 추적 — 상담 접수가 실제로 성공한 순간에만 전환 신호를 보낸다
//
// 공통 스크립트(wcslog.js, 공통키 s_3fd3b9f6f767)는 index.html에 있어 "방문"을 집계한다.
// 이 파일은 그 위에 "전환"을 얹는다. 둘 다 있어야 광고 보고서의 전환수가 0을 벗어난다.
// 실패해도 접수 흐름을 절대 막지 않는다 — 광고 집계보다 연락처를 받는 일이 먼저다.

interface NaverWcs {
  cnv: (type: string, value: string) => string;
  inflow: (domain?: string) => void;
}

declare global {
  interface Window {
    wcs?: NaverWcs;
    wcs_add?: Record<string, string>;
    _nasa?: Record<string, string>;
    wcs_do?: (nasa?: Record<string, string>) => void;
  }
}

/** 네이버 전환 유형 코드 — 2번이 "신청/예약"이고 상담 신청이 여기에 해당한다. */
const TYPE_APPLICATION = '2';

/** 전환 1건의 가치(원). 상담은 매출이 확정되지 않으므로 1로 둔다. */
const VALUE = '1';

/**
 * 상담 신청 1건을 네이버에 전환으로 알린다.
 * 접수 서버가 200을 돌려준 직후에만 부른다 — 실패한 접수를 전환으로 세면 숫자가 거짓이 된다.
 */
export function reportConsultConversion(): void {
  try {
    if (typeof window === 'undefined') return; // 프리렌더(빌드 시점)에는 아무것도 하지 않는다
    const { wcs, wcs_do } = window;
    if (!wcs || !wcs_do) return; // 광고 차단·스크립트 미로딩이면 조용히 넘어간다
    window._nasa = window._nasa || {};
    window._nasa.cnv = wcs.cnv(TYPE_APPLICATION, VALUE);
    wcs_do(window._nasa);
  } catch {
    /* 전환 보고 실패가 상담 접수를 방해해서는 안 된다 */
  }
}
