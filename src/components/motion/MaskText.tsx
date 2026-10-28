import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ElementType, ReactNode } from 'react';

interface MaskTextProps {
  lines: ReactNode[];
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
  delay?: number;
  stagger?: number;
}

/**
 * 행 단위 마스크 리빌 — 활자가 괘선 아래에서 밀려 올라온다.
 * 제목에만 쓴다. 본문까지 쓰면 읽는 속도를 방해한다.
 */
export default function MaskText({
  lines,
  as: Tag = 'h2',
  className,
  style,
  delay = 0,
  stagger = 0.09,
}: MaskTextProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || shown) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          obs.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [shown]);

  return (
    <Tag
      ref={ref}
      data-mask=""
      className={[className, shown ? 'in' : ''].filter(Boolean).join(' ')}
      style={style}
    >
      {lines.map((line, i) => (
        <span className="mask-line" key={i}>
          <span
            className="mask-inner"
            style={{ transitionDelay: `${delay + i * stagger}s` }}
          >
            {line}
          </span>
        </span>
      ))}
    </Tag>
  );
}
