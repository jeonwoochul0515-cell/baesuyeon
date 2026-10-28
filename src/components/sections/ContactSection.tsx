import { useState } from 'react';
import FadeIn from '../common/FadeIn';
import MaskText from '../motion/MaskText';
import { PHONE, ADDRESS } from '../../data/constants';
import { getAttr } from '../../lib/entry';
import { saveFailedLead } from '../../lib/leadOutbox';
import { reportConsultConversion } from '../../lib/naverConversion';

export default function ContactSection() {
  const [formData, setFormData] = useState({ name: '', phone: '', grade: '', message: '' });
  const [consent, setConsent] = useState(false);
  const [formSent, setFormSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  // 이 폼은 오랫동안 화면에만 "신청 완료"를 띄우고 어디로도 보내지 않았다(2026-09-02 발견).
  // 이제 챗봇과 같은 접수 서버(/api/consult)를 써서 원장님 휴대폰으로 문자가 나간다.
  const handleSubmit = async () => {
    if (sending) return;
    const name = formData.name.trim();
    // 자동완성이 "+82 10-…"로 채우면 821012345678이 된다 — 국내 번호로 바꿔 검사·전송한다
    const phone = formData.phone.replace(/[^0-9]/g, '').replace(/^82(?=1)/, '0');
    if (name.length < 2) {
      setErrMsg('학생 이름을 입력해 주세요.');
      return;
    }
    if (!/^01[0-9]{8,9}$/.test(phone)) {
      setErrMsg('휴대전화 번호를 확인해 주세요. (예: 010-1234-5678)');
      return;
    }
    if (!consent) {
      setErrMsg('개인정보 수집·이용에 동의해 주세요.');
      return;
    }
    setErrMsg('');
    setSending(true);
    try {
      const res = await fetch('/api/consult', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name,
          phone,
          grade: formData.grade,
          message: formData.message,
          via: '홈 상담신청 폼',
          attr: getAttr(),
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      reportConsultConversion(); // 접수 성공이 확인된 뒤에만 전환으로 센다
      setFormSent(true);
    } catch (err) {
      // 서버·회선 문제는 기기에 보관했다가 다음 방문 때 자동으로 다시 보낸다.
      // 접수가 안 됐는데 "완료"를 띄우면 연락처가 소리 없이 사라진다 — 그러지 않는다.
      const code = Number((err as Error).message);
      const retriable = !Number.isFinite(code) || code >= 500 || code === 429;
      if (retriable) {
        saveFailedLead({
          name,
          phone,
          grade: formData.grade,
          message: formData.message,
          via: '홈 상담신청 폼',
        });
        setErrMsg(
          `연결이 불안정해 접수가 완료되지 않았습니다. 남겨 주신 내용은 이 기기에 보관했다가 다음 방문 때 자동으로 다시 접수합니다. 급하시면 전화 ${PHONE}로 연락 주세요.`,
        );
      } else {
        setErrMsg(`접수 중 문제가 생겼습니다. 전화 ${PHONE}로 연락 주시면 바로 도와드리겠습니다.`);
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      id="contact"
      style={{
        padding: 'clamp(88px, 12vw, 144px) 0 clamp(88px, 10vw, 120px)',
        background: 'var(--bg-soft)',
        borderTop: '1px solid var(--rule)',
      }}
    >
      <div
        className="container"
        style={{ maxWidth: 820, margin: '0 auto', padding: '0 clamp(20px, 5vw, 72px)' }}
      >
        <FadeIn>
          <div className="eyebrow">Ch. 11 — 상담</div>
        </FadeIn>

        <MaskText
          className="section-title"
          style={{ fontSize: 'clamp(30px, 4.2vw, 52px)', marginTop: 22, marginBottom: 18 }}
          lines={[
            <span className="kr" key="1">어디서 막혔는지</span>,
            <span className="kr" key="2">먼저 재드립니다</span>,
          ]}
        />

        <FadeIn delay={0.08}>
          <p className="lede" style={{ marginBottom: 36, maxWidth: 560 }}>
            상담은 무료입니다. 학생의 현재 위치를 확인하고, 거기서부터 어떤 순서로
            올라갈지 알려드립니다.
          </p>
        </FadeIn>

        <FadeIn delay={0.15}>
          <div className="contact-direct">
            <a href={`tel:${PHONE.replace(/-/g, '')}`} className="contact-tile">
              <span className="eyebrow">전화 상담</span>
              <span className="contact-tel-no">{PHONE}</span>
              <span className="eyebrow contact-tile-cue">바로 걸기 →</span>
            </a>

            <a
              href="https://open.kakao.com/o/pnVVYrki"
              target="_blank"
              rel="noopener noreferrer"
              className="contact-tile contact-tile-kakao"
            >
              <span className="eyebrow">카카오톡 상담</span>
              <span className="contact-kakao-label">카카오톡으로 문의</span>
              <span className="eyebrow contact-tile-cue">오픈채팅 열기 →</span>
            </a>
          </div>

          <div
            style={{
              background: 'var(--card)',
              border: '1px solid var(--line)',
              padding: 'clamp(26px, 4vw, 44px)',
              marginTop: 20,
            }}
          >
            <div
              style={{
                fontFamily: 'var(--serif-kr)',
                fontSize: 21,
                fontWeight: 600,
                color: 'var(--ink)',
                letterSpacing: '-0.03em',
                marginBottom: 6,
              }}
            >
              온라인 상담 신청
            </div>
            <div className="eyebrow" style={{ textTransform: 'none', letterSpacing: '0.04em', marginBottom: 28 }}>
              이름과 연락처만 남겨주시면 빠르게 연락드립니다
            </div>

            {formSent ? (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--primary)' }}>신청이 완료되었습니다</div>
                <div style={{ fontSize: 14, color: 'var(--text)', marginTop: 8 }}>빠른 시간 내에 연락드리겠습니다.</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <input
                  className="input-field"
                  placeholder="학생 이름"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  autoFocus={false}
                />
                <input
                  className="input-field"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="연락처 (010-0000-0000)"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
                <select
                  className="input-field"
                  value={formData.grade}
                  onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                  style={{ color: formData.grade ? 'var(--ink)' : 'var(--muted)' }}
                >
                  <option value="">학년 선택 (선택사항)</option>
                  <option>초등 3학년</option>
                  <option>초등 4학년</option>
                  <option>초등 5학년</option>
                  <option>초등 6학년</option>
                  <option>중학 1학년</option>
                  <option>중학 2학년</option>
                  <option>중학 3학년</option>
                  <option>고등 1학년</option>
                  <option>고등 2학년</option>
                  <option>고등 3학년</option>
                </select>
                <textarea
                  className="input-field"
                  placeholder="궁금한 점이 있으시면 남겨주세요 (선택)"
                  rows={3}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  style={{ resize: 'vertical' }}
                />
                <label
                  style={{
                    display: 'flex', gap: 8, alignItems: 'flex-start',
                    fontSize: 13, lineHeight: 1.6, color: 'var(--text)', cursor: 'pointer', marginTop: 2,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    style={{ marginTop: 3, width: 16, height: 16, accentColor: 'var(--primary)', flex: 'none' }}
                  />
                  <span>
                    상담 회신을 위해 이름·연락처·학년·문의내용을 수집·이용하는 데 동의합니다.{' '}
                    <a
                      href="/privacy/"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: 'var(--primary)', textDecoration: 'underline' }}
                    >
                      개인정보처리방침
                    </a>
                  </span>
                </label>

                <button
                  className="cta-btn"
                  onClick={handleSubmit}
                  disabled={sending}
                  style={{
                    width: '100%', justifyContent: 'center', fontSize: 17, marginTop: 4, padding: '17px 36px',
                    opacity: sending ? 0.6 : 1,
                  }}
                >
                  {sending ? '접수 중…' : '무료 상담 신청하기'}
                </button>

                {errMsg && (
                  <div
                    role="alert"
                    style={{
                      fontSize: 13, lineHeight: 1.6, color: '#B3261E',
                      background: '#FDECEA', borderRadius: 8, padding: '10px 12px',
                    }}
                  >
                    {errMsg}
                  </div>
                )}

                <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                  개인정보는 상담 회신 목적으로만 사용되며 안전하게 관리됩니다
                </div>
              </div>
            )}
          </div>

          {/* 정원 안내 */}
          <div
            style={{
              marginTop: 22,
              padding: '16px 0',
              borderTop: '1px solid var(--rule)',
              fontFamily: 'var(--serif-kr)',
              fontSize: 14.5,
              color: 'var(--text)',
              lineHeight: 1.75,
            }}
          >
            <strong style={{ color: 'var(--ink)', fontWeight: 600 }}>반당 최대 5명</strong>으로
            운영되어 정원이 제한됩니다. 미리 상담 신청해 주세요.
          </div>

          {/* 위치 */}
          <div style={{
            marginTop: 32, background: 'var(--card)', overflow: 'hidden',
            border: '1px solid var(--line)',
          }}>
            <div style={{
              width: '100%', height: 280, position: 'relative',
              background: '#f0f0f0',
            }}>
              <iframe
                src="https://www.google.com/maps/embed/v1/place?key=AIzaSyBFw0Qbyq9zTFTd-tUY6dZWTgaQzuU17R8&q=%EA%B2%BD%EC%A3%BC%EC%8B%9C+%EC%9A%A9%EB%8B%B4%EB%A1%9C+104%EB%B2%88%EA%B8%B8+29-2"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="이룸수학 위치"
              />
            </div>
            <div style={{ padding: '24px 28px 26px' }}>
              <div
                style={{
                  fontFamily: 'var(--serif-kr)',
                  fontSize: 17,
                  fontWeight: 600,
                  marginBottom: 6,
                  color: 'var(--ink)',
                  letterSpacing: '-0.03em',
                }}
              >
                {ADDRESS}
              </div>
              <div className="eyebrow" style={{ textTransform: 'none', letterSpacing: '0.04em', marginBottom: 18 }}>
                경주시 황성동
              </div>
              {/* 경주 학부모는 네이버 지도를 주로 쓴다 — 플레이스(2027170145)를 먼저 둔다(2026-10-28 QA) */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <a
                  href="https://map.naver.com/p/entry/place/2027170145"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cta-btn"
                  style={{ padding: '12px 24px', fontSize: 11.5 }}
                >
                  네이버 지도에서 보기
                </a>
                <a
                  href="https://maps.google.com/?q=%EA%B2%BD%EC%A3%BC%EC%8B%9C+%EC%9A%A9%EB%8B%B4%EB%A1%9C+104%EB%B2%88%EA%B8%B8+29-2"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cta-btn"
                  style={{ padding: '12px 24px', fontSize: 11.5 }}
                >
                  Google 지도
                </a>
              </div>
            </div>
          </div>

          {/* 더 볼 곳 */}
          <div style={{ marginTop: 32, borderTop: '1px solid var(--ink)' }}>
            <a
              href="https://blog.naver.com/iroommath1"
              target="_blank"
              rel="noopener noreferrer"
              className="post-row"
              style={{ gridTemplateColumns: '110px 1fr 24px' }}
            >
              <span className="eyebrow">Naver</span>
              <div>
                <h3>네이버 블로그</h3>
                <p>수업 이야기와 내신 분석을 가장 먼저 올립니다</p>
              </div>
              <span className="eyebrow" style={{ justifySelf: 'end', color: 'var(--gold)' }}>→</span>
            </a>
            <a
              href="https://www.instagram.com/iroom_math?igsh=MXdxMnZtdDViZ2dxZg=="
              target="_blank"
              rel="noopener noreferrer"
              className="post-row"
              style={{ gridTemplateColumns: '110px 1fr 24px' }}
            >
              <span className="eyebrow">Instagram</span>
              <div>
                <h3>@iroom_math</h3>
                <p>교실의 하루와 학생들의 기록</p>
              </div>
              <span className="eyebrow" style={{ justifySelf: 'end', color: 'var(--gold)' }}>→</span>
            </a>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
