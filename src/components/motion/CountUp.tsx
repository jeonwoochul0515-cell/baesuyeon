import { useEffect, useRef, useState } from 'react';

interface CountUpProps {
  to: number;
  duration?: number;
  className?: string;
  /** 소수 자릿수 */
  decimals?: number;
}

/**
 * 화면에 들어오면 0에서 목표값까지 센다.
 * 프리렌더 HTML에는 목표값이 그대로 박혀 나간다(검색엔진이 "0"을 읽으면 곤란하다).
 */
export default function CountUp({ to, duration = 1500, className, decimals = 0 }: CountUpProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [value, setValue] = useState(to);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let frame = 0;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        obs.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          // easeOutExpo — 끝에서 부드럽게 멎는다
          const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
          setValue(Number((to * eased).toFixed(decimals)));
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        setValue(0);
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.5 },
    );
    obs.observe(el);
    return () => {
      obs.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [to, duration, decimals]);

  return (
    <span ref={ref} className={className}>
      {value.toFixed(decimals)}
    </span>
  );
}
