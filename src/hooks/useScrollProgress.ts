import { useEffect, useRef, useState } from 'react';
import { GREEK_CHAPTERS } from '../data/greek';

/** 한 장이 차지하는 화면 수. 사진 하나를 그만큼 오래 보여 주며 카메라가 움직인다. */
export const GREEK_CHAPTER_SPAN = 3;
/** 피날레(모임 → 새 세계)가 차지하는 화면 수. */
export const GREEK_FINALE_SPAN = 2;
/** 시퀀스 전체 길이. 진행도 1 = 이 값만큼 지나간 순간이다. */
export const GREEK_TOTAL_PHASES = GREEK_CHAPTERS.length * GREEK_CHAPTER_SPAN + GREEK_FINALE_SPAN;

function isStickyViewport() {
  return window.matchMedia('(min-width: 901px) and (min-height: 850px)').matches
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** 그리스 수학 챕터의 실제 위치로 이동한다. 헤더·히어로 내비에서 공유한다. */
export function scrollToGreekChapter(index: number) {
  if (typeof window === 'undefined') return;
  const safeIndex = Math.min(GREEK_CHAPTERS.length - 1, Math.max(0, Math.floor(index)));
  const section = document.getElementById('greek');
  const target = document.getElementById(`greek-chapter-${GREEK_CHAPTERS[safeIndex].id}`);
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

  if (isStickyViewport() && section) {
    const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
    const rect = section.getBoundingClientRect();
    const scrollable = Math.max(0, rect.height - viewportHeight);
    const top = window.scrollY + rect.top
      + scrollable * ((safeIndex * GREEK_CHAPTER_SPAN) / GREEK_TOTAL_PHASES);
    window.scrollTo({ top: Math.max(0, top), behavior });
    return;
  }

  target?.scrollIntoView({ behavior, block: 'start' });
}

/**
 * 대상 엘리먼트가 뷰포트를 지나가는 정도를 0~1로 돌려준다.
 * 스크롤 시퀀스(핀 고정 구간)의 진행도를 계산하는 데 쓴다.
 *
 * 0   = 섹션 상단이 화면 상단에 막 닿은 순간
 * 1   = 섹션 하단이 화면 하단에 닿은 순간
 *
 * rAF로 한 프레임에 한 번만 계산한다. 스크롤 핸들러에서 레이아웃을 매번 읽으면
 * 모바일에서 눈에 띄게 끊긴다. visualViewport가 있는 모바일 브라우저에서는
 * 주소창이 접히거나 펼쳐진 실제 표시 높이도 함께 반영한다.
 */
export function useScrollProgress<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let frame = 0;
    const viewportHeight = () => window.visualViewport?.height ?? window.innerHeight;
    const measure = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const scrollable = rect.height - viewportHeight();
      if (scrollable <= 0) {
        setProgress(rect.top <= 0 ? 1 : 0);
        return;
      }
      const passed = -rect.top;
      const next = Math.min(1, Math.max(0, passed / scrollable));
      setProgress(next);
    };

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(measure);
    };

    const visualViewport = window.visualViewport;
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    visualViewport?.addEventListener('resize', onScroll);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      visualViewport?.removeEventListener('resize', onScroll);
    };
  }, []);

  return [ref, progress] as const;
}
