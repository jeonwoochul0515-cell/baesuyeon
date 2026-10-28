// 프로그램 — 색색의 카드 대신 번호가 붙은 조판. 가격은 숫자 그대로 크게 둔다.
import Reveal from '../motion/Reveal';
import MaskText from '../motion/MaskText';
import Magnetic from '../motion/Magnetic';
import { PROGRAMS } from '../../data/programs';

interface ProgramSectionProps {
  scrollTo: (id: string) => void;
}

export default function ProgramSection({ scrollTo }: ProgramSectionProps) {
  return (
    <section
      id="program"
      style={{
        padding: 'clamp(88px, 12vw, 144px) 0',
        background: 'var(--bg-soft)',
        borderTop: '1px solid var(--rule)',
      }}
    >
      <div
        className="container"
        style={{ maxWidth: 1240, margin: '0 auto', padding: '0 clamp(20px, 5vw, 72px)' }}
      >
        <Reveal>
          <div className="eyebrow">Ch. 7 — 학년별 과정</div>
        </Reveal>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 32,
            flexWrap: 'wrap',
            marginTop: 24,
            marginBottom: 56,
          }}
        >
          <MaskText
            className="section-title"
            style={{ fontSize: 'clamp(30px, 4.2vw, 56px)' }}
            lines={[
              <span className="kr" key="1">수준에 맞는 자리에</span>,
              <span className="kr" key="2">앉히는 일부터</span>,
            ]}
          />
          <Reveal delay={0.1}>
            <p className="lede" style={{ maxWidth: 380, fontSize: 15.5 }}>
              학년이 아니라 수학적 역량으로 반을 배정합니다. 상담에서 현재 위치를 먼저
              확인한 뒤 과정을 정합니다.
            </p>
          </Reveal>
        </div>

        <div className="program-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
          {PROGRAMS.map((p, i) => (
            <Reveal key={p.grade} delay={0.08 * i}>
              <article className="program-card" style={{ height: '100%' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    marginBottom: 20,
                  }}
                >
                  <span className="eyebrow">{String(i + 1).padStart(2, '0')}</span>
                  <span className="eyebrow" style={{ color: 'var(--gold)' }}>{p.badge}</span>
                </div>

                <h3
                  style={{
                    fontFamily: 'var(--serif-kr)',
                    fontSize: 26,
                    fontWeight: 600,
                    color: 'var(--ink)',
                    letterSpacing: '-0.04em',
                    marginBottom: 8,
                  }}
                >
                  {p.grade}
                </h3>
                <p style={{ fontSize: 14.5, color: 'var(--muted)', marginBottom: 24 }}>{p.desc}</p>

                {p.price && (
                  <div
                    style={{
                      fontFamily: 'var(--serif)',
                      fontSize: 32,
                      fontWeight: 300,
                      color: 'var(--ink)',
                      letterSpacing: '-0.02em',
                      paddingBottom: 20,
                      marginBottom: 20,
                      borderBottom: '1px solid var(--rule)',
                    }}
                  >
                    {p.price}
                  </div>
                )}

                <ul style={{ display: 'flex', flexDirection: 'column', gap: 11, listStyle: 'none', margin: 0, padding: 0 }}>
                  {p.details.map((d, j) => (
                    <li
                      key={j}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '18px 1fr',
                        fontSize: 14.5,
                        color: 'var(--text)',
                        lineHeight: 1.7,
                      }}
                    >
                      <span style={{ color: 'var(--gold)', fontSize: 11 }}>✳</span>
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>

                {p.schedule && (
                  <div
                    style={{
                      marginTop: 22,
                      paddingTop: 14,
                      borderTop: '1px solid var(--rule)',
                      fontFamily: 'var(--mono)',
                      fontSize: 11.5,
                      letterSpacing: '0.06em',
                      color: 'var(--muted)',
                    }}
                  >
                    {p.schedule}
                  </div>
                )}
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.2}>
          <div
            style={{
              marginTop: 48,
              paddingTop: 32,
              borderTop: '1px solid var(--rule)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 24,
              flexWrap: 'wrap',
            }}
          >
            <p
              style={{
                fontFamily: 'var(--serif-kr)',
                fontSize: 'clamp(18px, 2.2vw, 24px)',
                color: 'var(--ink)',
                letterSpacing: '-0.03em',
                lineHeight: 1.6,
              }}
            >
              어떤 과정이 맞을지는 상담에서 정확히 알려드립니다
            </p>
            <Magnetic>
              <button className="cta-btn" onClick={() => scrollTo('contact')}>
                프로그램 상담
              </button>
            </Magnetic>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
