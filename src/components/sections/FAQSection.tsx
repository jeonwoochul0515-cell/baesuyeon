// FAQ — 카드 상자를 버리고 괘선 목록으로. 네이티브 details라 프리렌더·접근성은 그대로.
import Reveal from '../motion/Reveal';
import MaskText from '../motion/MaskText';
import { FAQS } from '../../data/faq';

export default function FAQSection() {
  return (
    <section
      id="faq"
      style={{
        padding: 'clamp(88px, 12vw, 144px) 0',
        borderTop: '1px solid var(--rule)',
      }}
    >
      <div
        className="container"
        style={{ maxWidth: 1240, margin: '0 auto', padding: '0 clamp(20px, 5vw, 72px)' }}
      >
        <div
          className="about-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 0.8fr) minmax(0, 1.2fr)',
            gap: 'clamp(24px, 5vw, 72px)',
            alignItems: 'start',
          }}
        >
          <div>
            <Reveal>
              <div className="eyebrow">Ch. 10 — 자주 묻는 질문</div>
            </Reveal>
            <MaskText
              className="section-title"
              style={{ fontSize: 'clamp(28px, 3.6vw, 46px)', marginTop: 22 }}
              lines={[
                <span className="kr" key="1">묻기 전에</span>,
                <span className="kr" key="2">먼저 적어 둡니다</span>,
              ]}
            />
            <Reveal delay={0.1}>
              <p className="lede" style={{ marginTop: 20, fontSize: 15.5 }}>
                위치·수업료·실적·내신 대비까지, 상담 전화에서 가장 많이 받는 질문입니다.
              </p>
            </Reveal>
          </div>

          <div style={{ borderTop: '1px solid var(--ink)' }}>
            {FAQS.map((item, i) => (
              <Reveal key={i} delay={0.04 * i}>
                <details className="faq-item">
                  <summary>
                    <span className="eyebrow faq-no">{String(i + 1).padStart(2, '0')}</span>
                    <h3>{item.q}</h3>
                    <span className="faq-mark" aria-hidden="true" />
                  </summary>
                  <p>{item.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
