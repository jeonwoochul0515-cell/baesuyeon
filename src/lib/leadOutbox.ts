// 접수 실패분 보관함 — 문자 발송이 유일한 전달 경로이므로, 서버·회선 문제로 접수가 실패하면
// 기기에 보관해 두었다가 다음 방문 때 자동으로 다시 보낸다. 연락처가 소리 없이 사라지는 것을
// 막는 마지막 그물이다. 400(형식 오류)은 다시 보내도 실패하므로 보관하지 않는다.
export interface PendingLead {
  name: string;
  phone: string;
  grade?: string;
  message?: string;
  chat?: string;
  via: string;
  at: number; // 저장 시각(ms)
  tries: number;
}

import { reportConsultConversion } from './naverConversion';

const KEY = 'iroom:outbox';
const MAX_ITEMS = 5;
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_TRIES = 5;

function load(): PendingLead[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as PendingLead[];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function save(items: PendingLead[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items.slice(-MAX_ITEMS)));
  } catch {
    /* 저장 불가(사생활 보호 모드 등)면 재전송은 포기한다 */
  }
}

export function saveFailedLead(lead: Omit<PendingLead, 'at' | 'tries'>) {
  const items = load().filter((x) => x.phone !== lead.phone); // 같은 번호는 최신 것만
  items.push({ ...lead, at: Date.now(), tries: 0 });
  save(items);
}

/** 다음 방문 때 호출 — 보관된 접수를 조용히 다시 보낸다. 성공하거나 만료되면 지운다. */
export async function flushFailedLeads(): Promise<number> {
  const items = load();
  if (!items.length) return 0;
  const now = Date.now();
  const rest: PendingLead[] = [];
  let sent = 0;
  for (const item of items) {
    if (now - item.at > MAX_AGE_MS || item.tries >= MAX_TRIES) continue; // 만료·과다 시도는 폐기
    try {
      const res = await fetch('/api/consult', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: item.name,
          phone: item.phone,
          grade: item.grade,
          message: item.message,
          chat: item.chat,
          via: item.via + ' (재전송)',
        }),
      });
      if (res.ok) {
        reportConsultConversion(); // 재전송으로 뒤늦게 접수된 것도 전환 1건이다
        sent++;
        continue;
      }
      if (res.status === 400) continue; // 고쳐도 안 되는 요청 — 폐기
      rest.push({ ...item, tries: item.tries + 1 });
    } catch {
      rest.push({ ...item, tries: item.tries + 1 });
    }
  }
  save(rest);
  return sent;
}
