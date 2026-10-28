// 학습 시스템 — 이모지 아이콘을 버리고 번호와 괘선으로 4단계를 세운다.
import Reveal from '../motion/Reveal';
import MaskText from '../motion/MaskText';
import { EXAM_PREP, TARGET_SCHOOLS, SYSTEM_TAGS } from '../../data/constants';

const FLOW = [
  { step: '개념', desc: '왜 그렇게 되는지부터' },
  { step: '유형', desc: '출제 지점 반복 훈련' },
  { step: '실전', desc: '기출로 시간까지 관리' },
  { step: '오답', desc: '틀린 자리를 끝까지 추적' },
];

export default function SystemSection() {
  return (
    <section id="system" style={{ padding: 'clamp(88px, 12vw, 144px) 0' }}>
      <div
        className="container"
        style={{ maxWidth: 1240, margin: '0 auto', padding: '0 clamp(20px, 5vw, 72px)' }}
      >
        <Reveal>
          <div className="eyebrow">Ch. 8 — 학습 시스템</div>
        </Reveal>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 32,
            flexWrap: 'wrap',
            marginTop: 24,
            marginBottom: 20,
          }}
        >
          <MaskText
            className="section-title"
            style={{ fontSize: 'clamp(30px, 4.2vw, 56px)' }}
            lines={[
              <span className="kr" key="1">순서를 건너뛴 점수는</span>,
              <span className="kr" key="2">시험장에서 가장 먼저 무너진다</span>,
            ]}
          />
          <Reveal delay={0.1}>
            <p className="lede" style={{ maxWidth: 360, fontSize: 15.5 }}>
              에우클레이데스가 왕에게 한 말 그대로입니다. 지름길 대신 네 단계를 차례로
              밟습니다.
            </p>
          </Reveal>
        </div>

        {/* 4단계 흐름 */}
        <Reveal delay={0.12}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              borderTop: '1px solid var(--ink)',
              marginTop: 40,
            }}
            className="exam-grid"
          >
            {FLOW.map((f, i) => (
              <div
                key={f.step}
                style={{
                  padding: '26px 22px 30px',
                  borderRight: i < FLOW.length - 1 ? '1px solid var(--rule)' : 'none',
                }}
              >
                <div className="eyebrow" style={{ marginBottom: 18 }}>
                  Step {String(i + 1).padStart(2, '0')}
                </div>
                <div
                  style={{
                    fontFamily: 'var(--serif-kr)',
                    fontSize: 27,
                    fontWeight: 600,
                    color: 'var(--ink)',
                    letterSpacing: '-0.04em',
                    marginBottom: 8,
                  }}
                >
                  {f.step}
                </div>
                <div style={{ fontSize: 14, color: 'var(--muted)', lineHeight: 1.7 }}>{f.desc}</div>
              </div>
            ))}
          </div>
        </Reveal>

        {/* 내신 대비 4단계 */}
        <div style={{ marginTop: 'clamp(56px, 8vw, 96px)' }}>
          <Reveal>
            <h3
              style={{
                fontFamily: 'var(--serif-kr)',
                fontSize: 20,
                fontWeight: 600,
                color: 'var(--ink)',
                letterSpacing: '-0.03em',
                marginBottom: 6,
              }}
            >
              내신 대비는 이렇게 굴러갑니다
            </h3>
          </Reveal>
          <div
            className="exam-grid"
            style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 0, marginTop: 20 }}
          >
            {EXAM_PREP.map((e, i) => (
              <Reveal key={e.title} delay={0.06 * i}>
                <div className="exam-card" style={{ height: '100%' }}>
                  <div className="eyebrow" style={{ marginBottom: 14 }}>
                    {String(i + 1).padStart(2, '0')}
                  </div>
                  <div
                    style={{
                      fontSize: 16.5,
                      fontWeight: 600,
                      color: 'var(--ink)',
                      marginBottom: 8,
                      fontFamily: 'var(--serif-kr)',
                      letterSpacing: '-0.03em',
                    }}
                  >
                    {e.title}
                  </div>
                  <div
                    style={{
                      fontSize: 14,
                      color: 'var(--text)',
                      lineHeight: 1.75,
                      whiteSpace: 'pre-line',
                    }}
                  >
                    {e.desc}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        {/* 분석 대상 학교 */}
        <Reveal delay={0.16}>
          <div
            style={{
              marginTop: 'clamp(56px, 8vw, 96px)',
              paddingTop: 28,
              borderTop: '1px solid var(--rule)',
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 220px) minmax(0, 1fr)',
              gap: 'clamp(20px, 4vw, 56px)',
            }}
            className="about-grid"
          >
            <div className="eyebrow">경주 지역 내신 분석 대상</div>
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 18px' }}>
                {TARGET_SCHOOLS.map((s) => (
                  <span
                    key={s}
                    style={{
                      fontFamily: 'var(--serif-kr)',
                      fontSize: 17,
                      color: 'var(--ink)',
                      letterSpacing: '-0.03em',
                    }}
                  >
                    {s}
                  </span>
                ))}
              </div>
              <div
                style={{
                  marginTop: 24,
                  paddingTop: 18,
                  borderTop: '1px solid var(--rule)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '8px 20px',
                }}
              >
                {SYSTEM_TAGS.map((t) => (
                  <span
                    key={t}
                    className="eyebrow"
                    style={{ textTransform: 'none', letterSpacing: '0.04em' }}
                  >
                    · {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
