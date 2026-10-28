// 섹션 사이 상담 유도 — 상자 대신 전폭 괘선 배너. dark면 무대 색으로 눌러 준다.
import Magnetic from '../motion/Magnetic';
import Reveal from '../motion/Reveal';

interface MidCTAProps {
  scrollTo: (id: string) => void;
  headline: string;
  sub: string;
  buttonText?: string;
  variant?: 'warm' | 'dark';
}

export default function MidCTA({
  scrollTo,
  headline,
  sub,
  buttonText = '무료 상담 신청',
  variant = 'warm',
}: MidCTAProps) {
  const isDark = variant === 'dark';

  return (
    <div
      className={isDark ? 'press' : undefined}
      style={{
        padding: 'clamp(56px, 8vw, 96px) clamp(20px, 5vw, 72px)',
        background: isDark ? undefined : 'var(--bg)',
        borderTop: '1px solid var(--rule)',
        borderBottom: '1px solid var(--rule)',
      }}
    >
      <div
        style={{
          maxWidth: 1240,
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 32,
          flexWrap: 'wrap',
        }}
      >
        <Reveal direction="none">
          <div>
            <h2
              className="section-title"
              style={{
                fontSize: 'clamp(24px, 3.2vw, 40px)',
                color: isDark ? 'var(--bg)' : 'var(--ink)',
                marginBottom: 12,
              }}
            >
              <span className="kr">{headline}</span>
            </h2>
            <p
              style={{
                fontSize: 15,
                lineHeight: 1.7,
                color: isDark ? 'rgba(242,241,237,0.6)' : 'var(--text)',
              }}
            >
              {sub}
            </p>
          </div>
        </Reveal>

        <Reveal direction="none" delay={0.08}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
            <Magnetic>
              <button
                className={`cta-btn${isDark ? ' on-press' : ''}`}
                onClick={() => scrollTo('contact')}
              >
                {buttonText}
              </button>
            </Magnetic>
            <span className="eyebrow" style={{ textTransform: 'none', letterSpacing: '0.04em' }}>
              상담은 무료입니다
            </span>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
