import type { CSSProperties, ElementType, ReactNode } from 'react';
import AnimatedContent from './AnimatedContent';

interface RevealProps {
  children: ReactNode;
  delay?: number;
  direction?: 'up' | 'left' | 'right' | 'none';
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
  threshold?: number;
}

/**
 * 기존 호출부를 공식 AnimatedContent의 GSAP/ScrollTrigger 구현에 연결한다.
 * AnimatedContent가 `as`를 받아 한 요소만 렌더링하므로 불필요한 래퍼가 생기지 않는다.
 */
export default function Reveal({
  children,
  delay = 0,
  direction = 'up',
  as: Tag = 'div',
  className,
  style,
  threshold = 0.16,
}: RevealProps) {
  return (
    <AnimatedContent
      as={Tag}
      distance={direction === 'none' ? 0 : 26}
      direction={direction === 'up' || direction === 'none' ? 'vertical' : 'horizontal'}
      reverse={direction === 'right'}
      threshold={threshold}
      delay={delay}
      data-reveal={direction}
      className={className}
      style={style}
    >
      {children}
    </AnimatedContent>
  );
}
