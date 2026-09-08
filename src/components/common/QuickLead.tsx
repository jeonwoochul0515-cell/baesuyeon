// 대화창 안에서 바로 연락처를 남기는 최소 입력칸 — 성함과 전화번호 두 칸.
// 상담 의사가 가장 높은 순간(대화 중)에 페이지를 옮기지 않고 접수를 끝내기 위한 컴포넌트다.
// 접수가 성공하면 그때까지의 대화가 원장님 문자로 함께 전달된다(폼에서 동의받는 항목).
import { useState } from 'react';
import { PHONE } from '../../data/constants';
import { getAttr } from '../../lib/entry';
import { saveFailedLead } from '../../lib/leadOutbox';
import { reportConsultConversion } from '../../lib/naverConversion';

type Status = 'idle' | 'sending' | 'ok' | 'err';

export default function QuickLead({
  via,
  initialPhone = '',
  transcript = '',
  onDone,
}: {
  via: string;
  /** 대화창에 이미 적어 준 번호를 미리 채워, 다시 입력하다 이탈하는 일을 줄인다 */
  initialPhone?: string;
  /** 접수 시점까지의 대화 전문 — 원장님이 미리 읽고 연락할 수 있게 함께 전달된다 */
  transcript?: string;
  /** 접수 성공 시 부모(이룸쌤)에게 알린다 — 이후 이어지는 대화 보고를 시작하기 위해 */
  onDone?: (name: string, phone: string) => void;
}) {
  const [status, setStatus] = useState<Status>('idle');
  const [errMsg, setErrMsg] = useState('');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;

    if (!data.consent) {
      setStatus('err');
      setErrMsg('개인정보 수집·이용에 동의해 주세요.');
      return;
    }
    const name = (data.name || '').trim();
    if (name.length < 2) {
      setStatus('err');
      setErrMsg('성함을 입력해 주세요.');
      return;
    }
    const cleanPhone = (data.phone || '').replace(/[^0-9]/g, '');
    if (!/^01[0-9]{8,9}$/.test(cleanPhone)) {
      setStatus('err');
      setErrMsg('휴대전화 번호를 확인해 주세요. (예: 010-1234-5678)');
      return;
    }

    setStatus('sending');
    const chat = transcript.slice(0, 6000);
    try {
      const res = await fetch('/api/consult', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name,
          phone: cleanPhone,
          company: data.company, // 허니팟
          chat,
          via,
          attr: getAttr(),
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      reportConsultConversion(); // 접수 성공이 확인된 뒤에만 전환으로 센다
      setStatus('ok');
      onDone?.(name, cleanPhone);
    } catch (err) {
      // 서버·회선 문제(5xx·네트워크 단절·레이트리밋)는 기기에 보관해 다음 방문 때 자동 재전송한다.
      const code = Number((err as Error).message);
      const retriable = !Number.isFinite(code) || code >= 500 || code === 429;
      if (retriable) {
        saveFailedLead({ name, phone: cleanPhone, chat, via });
        setErrMsg(
          `연결이 불안정해 접수가 완료되지 않았어요. 적어 주신 내용은 이 기기에 보관해 뒀다가 다음 방문 때 자동으로 다시 접수합니다. 급하시면 전화 ${PHONE}로 연락 주세요.`,
        );
      } else {
        setErrMsg(`접수 중 문제가 생겼어요. 전화 ${PHONE}로 연락 주시면 바로 도와드릴게요.`);
      }
      setStatus('err');
    }
  }

  if (status === 'ok') {
    return (
      <div className="quicklead done" role="status">
        <strong>접수됐어요.</strong>
        <p>원장님이 확인하는 대로 연락드릴게요. 급하시면 바로 전화 주셔도 됩니다.</p>
        <a href={`tel:${PHONE.replace(/-/g, '')}`} className="ql-call">
          전화 {PHONE}
        </a>
      </div>
    );
  }

  return (
    <form className="quicklead" onSubmit={onSubmit}>
      <p className="ql-title">원장님께 바로 전해 드릴까요</p>
      <p className="ql-sub">성함과 연락처만 남겨 주세요. 지금까지 나눈 이야기가 함께 전달돼서, 통화할 때 처음부터 다시 설명하지 않으셔도 됩니다.</p>

      {/* 허니팟 (스팸 차단, 사용자에겐 안 보임) */}
      <input className="honeypot" type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" />

      <div className="ql-row">
        <input name="name" required minLength={2} placeholder="성함" aria-label="성함" />
        <input
          name="phone"
          required
          inputMode="tel"
          placeholder="010-0000-0000"
          aria-label="연락처"
          defaultValue={initialPhone}
        />
      </div>

      <label className="ql-consent">
        <input type="checkbox" name="consent" value="agree" />
        <span>
          상담 회신을 위해 <strong>성함·연락처와 이룸쌤과 나눈 대화 내용</strong>을 수집·이용하는 데 동의합니다.{' '}
          <a href="/privacy/" target="_blank" rel="noopener noreferrer">
            개인정보처리방침
          </a>
        </span>
      </label>

      <button className="ql-submit" type="submit" disabled={status === 'sending'}>
        {status === 'sending' ? '접수 중…' : '상담 신청'}
      </button>

      {status === 'err' && <div className="ql-err">{errMsg}</div>}
    </form>
  );
}
