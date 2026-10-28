// 소개 — 카드 나열 대신 괘선 조판. 사진 한 장과 큰 인용 하나로 버틴다.
import Reveal from '../motion/Reveal';
import MaskText from '../motion/MaskText';
import Magnetic from '../motion/Magnetic';

interface AboutSectionProps {
  scrollTo: (id: string) => void;
}

const CREDENTIALS = [
  { k: '경력', v: '수학 전문 강사 20년' },
  { k: '지도 범위', v: '초등 3학년 – 고등 3학년' },
  { k: '전문', v: '경주 지역 학교별 내신 기출 분석' },
  { k: '배출', v: '서울대 · 고려대 · 의대 3관왕' },
];

export default function AboutSection({ scrollTo }: AboutSectionProps) {
  return (
    <section id="about" style={{ padding: 'clamp(88px, 12vw, 152px) 0' }}>
      <div
        className="container"
        style={{ maxWidth: 1240, margin: '0 auto', padding: '0 clamp(20px, 5vw, 72px)' }}
      >
        <Reveal>
          <div className="eyebrow">Ch. 6 — 가르치는 사람</div>
        </Reveal>

        <div
          className="about-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 0.9fr) minmax(0, 1.1fr)',
            gap: 'clamp(32px, 5vw, 80px)',
            alignItems: 'start',
            marginTop: 28,
          }}
        >
          <Reveal direction="right">
            <figure style={{ margin: 0 }}>
              <img
                src="/teacher.webp"
                alt="배수연 선생님 - 이룸수학 원장"
                width={928}
                height={1152}
                loading="lazy"
                decoding="async"
                style={{
                  width: '100%',
                  height: 'auto',
                  display: 'block',
                  borderRadius: 0,
                }}
              />
              <figcaption
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  borderTop: '1px solid var(--rule)',
                  marginTop: 14,
                  paddingTop: 12,
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--serif-kr)',
                    fontSize: 19,
                    fontWeight: 600,
                    color: 'var(--ink)',
                    letterSpacing: '-0.03em',
                  }}
                >
                  배수연
                </span>
                <span className="eyebrow">원장 · 이룸수학</span>
              </figcaption>
            </figure>
          </Reveal>

          <div>
            <MaskText
              className="section-title"
              style={{ fontSize: 'clamp(28px, 3.4vw, 46px)', marginBottom: 32 }}
              lines={[
                <span className="kr" key="1">재지 않고 가르치면</span>,
                <span className="kr" key="2">사다리를 헛디딘다</span>,
              ]}
            />

            <Reveal delay={0.1}>
              <p className="lede">
                20년 동안 많은 학생을 만나며 확인한 것은 하나입니다. 같은 단원에서 막혀도
                막힌 지점은 학생마다 다릅니다. 그래서 진도를 먼저 빼지 않고,
                <strong style={{ color: 'var(--ink)', fontWeight: 600 }}> 지금 어디서 무너지는지부터 잽니다.</strong>
              </p>
            </Reveal>

            <Reveal delay={0.16}>
              <p className="lede" style={{ marginTop: 20 }}>
                개념 → 유형 → 실전 → 오답. 네 단계를 순서대로 밟고, 학교별 기출과 성취도를
                근거로 내신을 분석합니다. 반을 최대 5명으로 묶는 것도 같은 이유입니다.
                그 인원을 넘으면 한 명의 실수 습관까지 따라갈 수 없습니다.
              </p>
            </Reveal>

            <Reveal delay={0.22}>
              <blockquote
                style={{
                  margin: '40px 0 0',
                  paddingLeft: 26,
                  borderLeft: '1px solid var(--gold)',
                  fontFamily: 'var(--serif-kr)',
                  fontSize: 'clamp(19px, 2.2vw, 25px)',
                  lineHeight: 1.65,
                  color: 'var(--ink)',
                  letterSpacing: '-0.03em',
                }}
              >
                “여러분에게 쉽게 다가가기 위해 노력합니다. 내신 대비와 수능 준비는 물론,
                대학별 고난도 문제까지 체계적으로 안내드립니다.”
              </blockquote>
            </Reveal>

            <Reveal delay={0.28}>
              <dl style={{ marginTop: 44 }}>
                {CREDENTIALS.map((c) => (
                  <div
                    key={c.k}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '112px 1fr',
                      gap: 16,
                      padding: '15px 0',
                      borderTop: '1px solid var(--rule)',
                      alignItems: 'baseline',
                    }}
                  >
                    <dt className="eyebrow">{c.k}</dt>
                    <dd style={{ fontSize: 15.5, color: 'var(--ink)' }}>{c.v}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>

            <Reveal delay={0.34}>
              <div style={{ marginTop: 40 }}>
                <Magnetic>
                  <button className="cta-btn" onClick={() => scrollTo('contact')}>
                    무료 상담 신청
                  </button>
                </Magnetic>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
