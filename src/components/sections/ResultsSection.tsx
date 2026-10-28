// 성과 — 색 카드 대신 표 조판. 숫자는 세리프로 크게, 나머지는 조용하게.
import Reveal from '../motion/Reveal';
import MaskText from '../motion/MaskText';
import Magnetic from '../motion/Magnetic';
import { GRADE_IMPROVEMENTS, UNIVERSITY_RESULTS, TESTIMONIALS } from '../../data/results';

interface ResultsSectionProps {
  scrollTo: (id: string) => void;
}

export default function ResultsSection({ scrollTo }: ResultsSectionProps) {
  return (
    <section
      id="results"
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
          <div className="eyebrow">Ch. 9 — 남은 결과</div>
        </Reveal>

        <MaskText
          className="section-title"
          style={{ fontSize: 'clamp(30px, 4.2vw, 56px)', marginTop: 24, marginBottom: 56 }}
          lines={[
            <span className="kr" key="1">7.2도의 차이가</span>,
            <span className="kr" key="2">어디까지 갔는지</span>,
          ]}
        />

        {/* 성적 상승 */}
        <Reveal>
          <div className="eyebrow" style={{ marginBottom: 4 }}>성적 상승 사례</div>
        </Reveal>
        <div style={{ borderTop: '1px solid var(--ink)', marginTop: 14 }}>
          {GRADE_IMPROVEMENTS.map((s, i) => (
            <Reveal key={`${s.name}-${i}`} delay={0.05 * i}>
              <article
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 220px) minmax(0, 1fr)',
                  gap: 'clamp(16px, 3vw, 48px)',
                  padding: '30px 0',
                  borderBottom: '1px solid var(--rule)',
                  alignItems: 'start',
                }}
                className="result-row"
              >
                <div>
                  <div
                    style={{
                      fontFamily: 'var(--serif-kr)',
                      fontSize: 18,
                      fontWeight: 600,
                      color: 'var(--ink)',
                      letterSpacing: '-0.03em',
                    }}
                  >
                    {s.name} 학생
                  </div>
                  <div className="eyebrow" style={{ marginTop: 7 }}>
                    {s.school} · {s.grade} · {s.period}
                  </div>
                </div>

                <div>
                  {/* 전·후는 숫자가 아니라 문장이다 — 한 줄로 흐르게 둔다 */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'baseline',
                      gap: 14,
                      flexWrap: 'wrap',
                      marginBottom: 12,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: 'var(--serif-kr)',
                        fontSize: 16,
                        color: 'var(--muted)',
                        letterSpacing: '-0.02em',
                      }}
                    >
                      {s.before}
                    </span>
                    <span style={{ color: 'var(--gold)', fontSize: 13 }}>→</span>
                    <span
                      style={{
                        fontFamily: 'var(--serif-kr)',
                        fontSize: 'clamp(22px, 2.4vw, 30px)',
                        fontWeight: 600,
                        color: 'var(--ink)',
                        letterSpacing: '-0.04em',
                        lineHeight: 1.3,
                      }}
                    >
                      {s.after}
                    </span>
                  </div>

                  <p
                    style={{
                      fontSize: 15,
                      color: 'var(--text)',
                      lineHeight: 1.8,
                      fontFamily: 'var(--serif-kr)',
                    }}
                  >
                    “{s.quote}”
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        {/* 대학 합격 — 어두운 무대로 한 번 눌러 준다 */}
        <Reveal delay={0.1}>
          <div
            className="press"
            style={{
              marginTop: 'clamp(56px, 8vw, 96px)',
              padding: 'clamp(36px, 5vw, 64px)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                gap: 20,
                flexWrap: 'wrap',
                marginBottom: 36,
              }}
            >
              <h3
                className="display"
                style={{ fontSize: 'clamp(22px, 2.6vw, 32px)' }}
              >
                <span className="kr">이룸수학에서 이룬 합격</span>
              </h3>
              <span className="eyebrow">2026 수시 기준</span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                borderTop: '1px solid var(--press-line)',
              }}
            >
              {UNIVERSITY_RESULTS.map((u, i) => (
                <div
                  key={`${u.univ}-${i}`}
                  style={{
                    padding: '24px 22px 26px',
                    borderRight: '1px solid var(--press-line)',
                    borderBottom: '1px solid var(--press-line)',
                  }}
                >
                  <div className="eyebrow" style={{ color: 'var(--gold)', marginBottom: 12 }}>
                    {u.type}
                  </div>
                  <div
                    style={{
                      fontFamily: 'var(--serif-kr)',
                      fontSize: 19,
                      fontWeight: 600,
                      color: 'var(--bg)',
                      letterSpacing: '-0.03em',
                      marginBottom: 5,
                    }}
                  >
                    {u.univ}
                  </div>
                  <div style={{ fontSize: 14, color: 'rgba(242,241,237,0.55)' }}>{u.dept}</div>
                  <div className="eyebrow" style={{ marginTop: 12 }}>{u.name} 학생</div>
                </div>
              ))}
            </div>

            <p
              style={{
                marginTop: 24,
                fontSize: 12.5,
                lineHeight: 1.8,
                color: 'rgba(242,241,237,0.35)',
              }}
            >
              개인정보 보호를 위해 이름은 익명 처리했습니다. 실제 학생·학부모 동의 하에
              게재된 사례입니다.
            </p>
          </div>
        </Reveal>

        {/* 학부모 후기 */}
        <div style={{ marginTop: 'clamp(56px, 8vw, 96px)' }}>
          <Reveal>
            <div className="eyebrow" style={{ marginBottom: 14 }}>학부모 후기</div>
          </Reveal>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 0,
              borderTop: '1px solid var(--ink)',
            }}
          >
            {TESTIMONIALS.map((t, i) => (
              <Reveal key={i} delay={0.06 * i}>
                <figure
                  style={{
                    margin: 0,
                    padding: '28px 26px 30px 0',
                    height: '100%',
                  }}
                >
                  <div
                    style={{
                      color: 'var(--gold)',
                      fontSize: 11,
                      letterSpacing: 3,
                      marginBottom: 16,
                    }}
                  >
                    {'★'.repeat(t.stars)}
                  </div>
                  <blockquote
                    style={{
                      fontFamily: 'var(--serif-kr)',
                      fontSize: 15.5,
                      color: 'var(--ink)',
                      lineHeight: 1.85,
                      margin: 0,
                      letterSpacing: '-0.02em',
                    }}
                  >
                    “{t.text}”
                  </blockquote>
                  <figcaption
                    className="eyebrow"
                    style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--rule)' }}
                  >
                    {t.parent}
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal delay={0.12}>
          <div
            style={{
              marginTop: 'clamp(48px, 7vw, 80px)',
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
              className="section-title"
              style={{ fontSize: 'clamp(20px, 2.6vw, 30px)' }}
            >
              <span className="kr">다음 줄에 올라갈 이름은 아직 비어 있습니다</span>
            </p>
            <Magnetic>
              <button className="cta-btn" onClick={() => scrollTo('contact')}>
                무료 상담 신청
              </button>
            </Magnetic>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
