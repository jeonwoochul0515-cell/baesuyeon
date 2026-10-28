import type React from 'react';
import AnimatedContent from '../motion/AnimatedContent';

interface FadeInProps {
  children: React.ReactNode;
  delay?: number;
  direction?: 'up' | 'down' | 'left' | 'right' | 'none';
  style?: React.CSSProperties;
}

export default function FadeIn({ children, delay = 0, direction = 'up', style = {} }: FadeInProps) {
  return (
    <AnimatedContent
      distance={direction === 'none' ? 0 : 40}
      direction={direction === 'left' || direction === 'right' ? 'horizontal' : 'vertical'}
      reverse={direction === 'down' || direction === 'right'}
      delay={delay}
      style={style}
    >
      {children}
    </AnimatedContent>
  );
}
