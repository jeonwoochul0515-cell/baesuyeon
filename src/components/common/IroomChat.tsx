// 이룸쌤 상담 위젯 — 캐릭터가 먼저 말을 걸고, 대화로 아이의 상황을 정리해 원장님 상담으로 잇는다.
// 프리렌더 주의: 마운트 후에만 렌더한다(정적 HTML에 위젯 흔적이 0이어야 한다).
// 대화 이력은 sessionStorage에만 둔다 — 서버는 무상태라 어디에도 저장하지 않는다.
import { useCallback, useEffect, useRef, useState } from 'react';
import QuickLead from './QuickLead';
import { PHONE } from '../../data/constants';
import { getEntry, officeOpenNow } from '../../lib/entry';
import type { Entry } from '../../lib/entry';
import { flushFailedLeads } from '../../lib/leadOutbox';
import '../../styles/iroom.css';

type Expression = 'base' | 'empathy' | 'explain' | 'calm' | 'cheer';

interface Msg {
  role: 'user' | 'assistant';
  content: string;
  expression?: Expression;
}

const IMG: Record<Expression, string> = {
  base: '/iroom/iroom-base.jpg',
  empathy: '/iroom/iroom-empathy.jpg',
  explain: '/iroom/iroom-explain.jpg',
  calm: '/iroom/iroom-calm.jpg',
  cheer: '/iroom/iroom-cheer.jpg',
};

const CHIPS = [
  '아이가 수학을 너무 어려워해요',
  '수강료랑 수업 시간이 궁금해요',
  '내신 대비는 어떻게 하나요',
  '상담 한번 받아보고 싶어요',
];

const KEY_MSGS = 'iroom:msgs';
const KEY_OPEN = 'iroom:open';
const KEY_RELAY = 'iroom:relay'; // 접수한 손님 — {name, phone, n(마지막 보고 시점 메시지 수)}
// 능동성 최우선: 손님이 보는 화면마다 먼저 설명하고 말을 건다.
// 유일한 억제는 "같은 화면을 2분 안에 또 봤을 때"뿐 — 끄기 스위치는 두지 않는다.
const KEY_SEEN = 'iroom:seen:';
const SPEAK_COOLDOWN = 2 * 60 * 1000;

const spokenRecently = (key: string): boolean => {
  try {
    return Date.now() - parseInt(sessionStorage.getItem(KEY_SEEN + key) || '0', 10) < SPEAK_COOLDOWN;
  } catch {
    return false;
  }
};
const markSpoken = (key: string) => {
  try {
    sessionStorage.setItem(KEY_SEEN + key, String(Date.now()));
  } catch {
    /* 무시 */
  }
};

const pick = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];

/** 섹션별 안내말 — 손님이 그 섹션을 보고 있으면 이룸쌤이 무엇을 보고 있는지 먼저 설명한다. */
function sectionIntro(id: string): string | null {
  switch (id) {
    case 'about':
      return '여기 계신 배수연 원장님이 수학만 20년 하신 분이에요. 반당 최대 5명으로 묶는 것도 아이 실수 유형을 직접 보시려고 그렇게 하신 거예요. 아이가 몇 학년인가요?';
    case 'program':
      return '초등부 월 20만원, 중등부 30만원, 고등부 40만원이에요. 중등부는 월·수·금 저녁 6시부터고 고등부는 오전반과 주말반을 같이 돌려요. 어느 학년 보고 계셨어요?';
    case 'system':
      return '여기가 이룸수학이 다른 점이에요. 주차별로 개념을 쌓고, 아이마다 자주 틀리는 실수를 따로 기록해서 다음 주에 그것만 다시 잡아요. 지금 아이가 어느 단원부터 막히나요?';
    case 'results':
      return '여기 나온 건 실제 다녔던 학생들 결과예요. 경주고 학생은 3년 다니고 서울대·고려대 같이 붙었고, 문화고 학생은 의대 세 곳에 붙었어요. 아이는 어느 학교 다니나요?';
    case 'faq':
      return '자주 묻는 것들을 모아 뒀는데, 여기 없는 게 궁금하시면 저한테 바로 물어보세요. 수업 시간이든 교재든 아는 대로 말씀드릴게요.';
    case 'blog':
      return '원장님이 블로그에 단원별 시험 대비 글을 올리세요. 아이 학년 말씀해 주시면 지금 시기에 뭘 봐야 하는지 짚어 드릴게요.';
    case 'contact':
      return '성함이랑 연락처만 남기시면 원장님이 확인하는 대로 연락드려요. 뭘 적을지 막막하시면 저랑 먼저 상황을 정리하고 남기셔도 돼요.';
    default:
      return null;
  }
}

/** 첫마디 — 재방문 > 유입 경로 > 시간대 순. 매번 같은 문장이 안 나오게 변형 중 무작위. */
function greetingFor(entry: Entry, revisit: boolean): string {
  if (revisit)
    return pick([
      '다시 와 주셨네요. 지난번 이야기 이어서 하셔도 되고, 새로 궁금한 게 생겼으면 그것부터 말씀해 주세요.',
      '또 뵙네요. 그 사이에 아이 시험이나 학원 일정에 달라진 게 있으면 알려 주세요.',
    ]);
  if (entry.kind === 'ad' && entry.query)
    return pick([
      `"${entry.query}" 찾아보고 계셨죠. 딱 그 얘기, 여기서 물어보시면 돼요. 아이가 몇 학년인가요?`,
      `"${entry.query}" 검색해서 와 주셨네요. 궁금하신 부분부터 편하게 말씀해 주세요.`,
    ]);
  if (entry.kind === 'ad' || entry.kind === 'search')
    return pick([
      `${entry.via ? entry.via + '에서 ' : ''}학원 알아보시다 오셨죠. 저희는 경주 황성동에 있고 반당 최대 5명으로 수업해요. 아이가 몇 학년인가요?`,
      '학원 알아보는 게 제일 품이 많이 들죠. 아이 학년이랑 다니는 학교만 알려 주시면 지금 뭐가 중요한지 짚어 드릴게요.',
    ]);
  if (entry.kind === 'blog')
    return '블로그 글 보고 와 주셨네요. 글에 다 못 담은 우리 아이 이야기는 여기서 물어보시면 돼요. 어느 학년이에요?';
  if (entry.kind === 'sns')
    return `${entry.via || 'SNS'}에서 보고 와 주셨네요. 반갑습니다. 아이 수학 때문에 알아보고 계신 거죠?`;
  if (entry.kind === 'kakao')
    return '카카오톡에서 넘어와 주셨네요. 상담 전에 상황을 정리해 두면 통화가 훨씬 짧아져요. 아이가 몇 학년인가요?';
  const h = new Date().getHours();
  if (h >= 22 || h < 5)
    return pick([
      '늦은 시간까지 학원 알아보고 계셨네요. 지금 저랑 정리해 두시면 내일 원장님이 바로 이어받으세요. 아이가 몇 학년인가요?',
      '이 시간까지 마음이 안 놓이셨나 봐요. 아이 학년이랑 지금 수학이 어떤 상태인지만 말씀해 주세요.',
    ]);
  if (h < 9) return '아침 일찍부터 알아보고 계시네요. 아이 학년이랑 다니는 학교 알려 주시면 지금 뭐부터 잡으면 좋을지 말씀드릴게요.';
  return pick([
    '안녕하세요, 이룸수학 상담실장 이룸쌤이에요. 아이 수학 때문에 오셨죠? 몇 학년인지부터 알려 주세요.',
    '어서 오세요. 여기는 경주 황성동에 있는 수학 교습소고, 반당 최대 5명으로 수업해요. 아이가 몇 학년인가요?',
  ]);
}

/** 문장 속 휴대전화 번호를 찾아 숫자만 돌려준다 — 대화창 번호는 접수되지 않으므로 폼으로 안내하기 위해 */
function extractPhone(text: string): string {
  const m = text.match(/(^|\D)(01[016789][-.\s]?\d{3,4}[-.\s]?\d{4})(?=\D|$)/);
  if (!m) return '';
  const digits = m[2].replace(/\D/g, '');
  return /^01[0-9]{8,9}$/.test(digits) ? digits : '';
}

function loadMsgs(): Msg[] {
  try {
    const raw = sessionStorage.getItem(KEY_MSGS);
    if (raw) return JSON.parse(raw) as Msg[];
  } catch {
    /* 사생활 보호 모드 등 — 새 대화로 시작 */
  }
  return [];
}

export default function IroomChat() {
  const [mounted, setMounted] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [office, setOffice] = useState(true);
  const [peek, setPeek] = useState(false); // 아바타 등장
  const [bubble, setBubble] = useState(false); // 먼저 건네는 말풍선
  const [bubbleTyped, setBubbleTyped] = useState(0);
  const [bubbleKey, setBubbleKey] = useState(0); // 말풍선 내용이 바뀔 때 타이핑을 재시동하는 키
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [pending, setPending] = useState(false);
  const [typed, setTyped] = useState(0); // 마지막 답변의 타이핑 진행도
  const [leadOpen, setLeadOpen] = useState(false);
  const [nearContact, setNearContact] = useState(false); // 상담신청 구간에서는 위젯이 비킨다
  const [prefillPhone, setPrefillPhone] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const sendingRef = useRef(false); // 전송 중복 잠금(네이티브·합성 이벤트 이중 경로 대비)
  const greeting = useRef('');
  const contactNoted = useRef(false); // "대화창 번호는 접수 안 돼요" 안내를 대화당 한 번만
  const openRef = useRef(false);

  // 마운트 후에만 존재 — 프리렌더된 HTML에는 아무것도 남지 않는다
  useEffect(() => {
    setMounted(true);
    setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    setOffice(officeOpenNow());
    const saved = loadMsgs();
    setMessages(saved);
    greeting.current = greetingFor(getEntry(), saved.length > 0);
    try {
      if (sessionStorage.getItem(KEY_OPEN) === '1' && saved.length) setOpen(true);
    } catch {
      /* 무시 */
    }
    // 지난 방문에 전달되지 못한 접수가 있으면 조용히 다시 보낸다
    void flushFailedLeads();

    // 등장 연출: 3.5초 뒤 아바타가 튀어나오고, 잠시 후 말을 건다
    const t1 = window.setTimeout(() => setPeek(true), 3500);
    let t2 = 0;
    if (!spokenRecently('home')) {
      markSpoken('home');
      // 폰에서는 첫 화면에서 말풍선을 띄우지 않는다 — 히어로의 "무료 상담 신청"·"전화 상담"
      // 버튼 바로 위에 앉아 통째로 가려버리기 때문(2026-09-02 폰 화면 실측).
      // 아바타만 먼저 나오고, 손님이 아래로 내려가 버튼이 없는 화면에 닿으면 그때 말을 건다.
      const phone = window.matchMedia('(max-width: 560px)').matches;
      if (!phone) t2 = window.setTimeout(() => setBubble(true), 4300);
    }
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  useEffect(() => {
    openRef.current = open;
    // 대화창이 열려 있는 동안에는 화면 아래 고정 CTA 바를 내린다 — 대화창이 그 위를 덮어
    // 전화·카카오톡 버튼이 눌리지 않기 때문(태블릿 폭에서 실측). 대화창 안에 같은 버튼이 있다.
    document.body.classList.toggle('iroom-chat-open', open);
    try {
      sessionStorage.setItem(KEY_OPEN, open ? '1' : '0');
    } catch {
      /* 무시 */
    }
    return () => document.body.classList.remove('iroom-chat-open');
  }, [open]);

  // 상담신청 구간에서는 위젯이 비킨다 — 그 화면의 전화·카카오톡 버튼이 전환의 마지막 관문인데
  // 캐릭터가 그 위에 앉으면 전환을 직접 깎아먹는다(2026-09-02 폰 화면 실측으로 확인).
  // 화면 아래 고정 CTA 바가 같은 구간에서 숨는 것과 같은 원칙이다.
  useEffect(() => {
    if (!mounted) return;
    const el = document.getElementById('contact');
    if (!el) return;
    const obs = new IntersectionObserver((es) => setNearContact(es.some((e) => e.isIntersecting)), {
      rootMargin: '0px 0px -15% 0px',
      threshold: 0,
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [mounted]);

  // 원페이지 사이트라 경로가 바뀌지 않는다 — 화면 가운데 띠에 들어온 섹션을 감지해 먼저 말을 건다.
  // (라우트 이동만 보고 있으면 캐릭터가 스크롤 내내 조용해진다)
  useEffect(() => {
    if (!mounted) return;
    const ids = ['about', 'program', 'system', 'results', 'blog', 'faq', 'contact'];
    const nodes = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (!nodes.length) return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const id = e.target.id;
          const line = sectionIntro(id);
          if (!line) continue;
          if (spokenRecently(id)) continue;
          markSpoken(id);
          if (openRef.current) {
            // 대화창이 열려 있으면 말풍선 대신 대화 안에 안내를 이어붙인다
            setMessages((m) => [...m, { role: 'assistant', content: line, expression: 'explain' }]);
          } else if (id === 'contact') {
            // 상담신청 구간에서는 말풍선을 띄우지 않는다 — 전화·카카오톡 버튼을 가리기 때문.
            // 이미 결심한 손님을 붙잡는 것보다 버튼을 비워 주는 편이 낫다.
            break;
          } else {
            greeting.current = line;
            setPeek(true); // 등장 대기(3.5초) 전에 스크롤해도 안내가 보이게
            setBubbleTyped(0);
            setBubbleKey((k) => k + 1); // 말풍선이 이미 떠 있어도 타이핑이 새로 시작되게
            setBubble(true);
          }
          break; // 한 번에 한 섹션만
        }
      },
      { rootMargin: '-40% 0px -40% 0px', threshold: 0 },
    );
    nodes.forEach((n) => obs.observe(n));
    return () => obs.disconnect();
  }, [mounted]);

  // 말풍선은 잠깐 떠 있다가 스스로 접힌다 — 폰에서는 말풍선이 화면 폭을 거의 다 차지해
  // 그 아래 있는 전화·카카오톡 버튼을 가린다(2026-09-02 사용자 지적).
  // 접혀도 캐릭터가 사라지는 것은 아니다. 아바타는 그대로 있고, 다음 화면에서 다시 말을 건다.
  useEffect(() => {
    if (!bubble) return;
    const dwell = Math.min(20000, 8000 + greeting.current.length * 45); // 읽을 시간만큼만
    const t = window.setTimeout(() => setBubble(false), dwell);
    return () => window.clearTimeout(t);
  }, [bubble, bubbleKey]);

  // 말풍선 첫마디 타이핑
  useEffect(() => {
    if (!bubble) return;
    if (reduced) {
      setBubbleTyped(greeting.current.length);
      return;
    }
    const iv = window.setInterval(() => {
      setBubbleTyped((n) => {
        if (n >= greeting.current.length) {
          window.clearInterval(iv);
          return n;
        }
        return n + 1;
      });
    }, 32);
    return () => window.clearInterval(iv);
  }, [bubble, reduced, bubbleKey]);

  // 대화 저장(이 기기, 이 탭 세션에만)
  useEffect(() => {
    try {
      if (messages.length) sessionStorage.setItem(KEY_MSGS, JSON.stringify(messages.slice(-30)));
    } catch {
      /* 저장 실패는 무시 */
    }
  }, [messages]);

  const scrollDown = useCallback(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);

  // 마지막 답변 한 글자씩 타이핑
  const last = messages[messages.length - 1];
  useEffect(() => {
    if (!last || last.role !== 'assistant') return;
    if (reduced) {
      setTyped(last.content.length);
      return;
    }
    setTyped(0);
    const iv = window.setInterval(() => {
      setTyped((n) => {
        if (n >= last.content.length) {
          window.clearInterval(iv);
          return n;
        }
        if (n % 8 === 0) scrollDown();
        return n + 1;
      });
    }, 24);
    return () => window.clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length, reduced]);

  useEffect(scrollDown, [messages.length, pending, leadOpen, scrollDown]);

  function openChat() {
    setBubble(false);
    setOpen(true);
    if (messages.length === 0) {
      setMessages([
        {
          role: 'assistant',
          content: (greeting.current || greetingFor(getEntry(), false)) + ' 여기 대화는 이 기기에만 남아요.',
          expression: 'base',
        },
      ]);
    }
  }

  // 접수 후 대화 보고 — 접수한 손님이 그 뒤로 대화를 더 이어갔으면 누적 전문을 원장님께 한 번 더 보낸다.
  // 트리거: 대화창 닫힘 / 페이지 이탈. 새 메시지가 있을 때만 보내며 항상 최신 완본을 보낸다.
  const loadRelay = (): { name: string; phone: string; n: number } | null => {
    try {
      const raw = sessionStorage.getItem(KEY_RELAY);
      return raw ? (JSON.parse(raw) as { name: string; phone: string; n: number }) : null;
    } catch {
      return null;
    }
  };
  const startRelay = useCallback(
    (name: string, phone: string) => {
      try {
        sessionStorage.setItem(KEY_RELAY, JSON.stringify({ name, phone, n: messages.length }));
      } catch {
        /* 저장 불가면 이어짐 보고는 포기(접수 시 전문은 이미 전달됨) */
      }
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          content:
            '접수됐어요. 지금까지 나눈 이야기도 함께 전달됐으니 원장님이 미리 읽고 연락드릴 거예요. 더 하실 말씀 있으면 이어서 말씀해 주세요.',
          expression: 'cheer',
        },
      ]);
    },
    [messages.length],
  );
  const relayNow = useCallback(() => {
    const relay = loadRelay();
    if (!relay) return;
    if (messages.length <= relay.n) return;
    const chat = messages
      .map((m) => (m.role === 'user' ? '손님: ' : '이룸쌤: ') + m.content)
      .join('\n')
      .slice(0, 6000);
    try {
      const payload = JSON.stringify({ name: relay.name, phone: relay.phone, chat });
      const blob = new Blob([payload], { type: 'application/json' });
      if (!navigator.sendBeacon?.('/api/chat-relay', blob)) {
        void fetch('/api/chat-relay', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: payload,
          keepalive: true,
        });
      }
      sessionStorage.setItem(KEY_RELAY, JSON.stringify({ ...relay, n: messages.length }));
    } catch {
      /* 보고 실패는 조용히 — 다음 트리거에서 다시 시도된다 */
    }
  }, [messages]);
  useEffect(() => {
    const onHide = () => relayNow();
    // pagehide가 오지 않는 모바일 브라우저를 대비해 visibilitychange도 함께 본다
    const onVis = () => {
      if (document.visibilityState === 'hidden') relayNow();
    };
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [relayNow]);

  // 대화창에 적힌 번호는 어디에도 접수되지 않는다 — 그 사실을 이룸쌤이 즉시 바로잡고,
  // 실제로 전달되는 유일한 경로(접수 폼)를 번호를 미리 채워서 열어 준다. 연락처 유실 방지 장치.
  function noteContact(phone: string) {
    setPrefillPhone(phone);
    setLeadOpen(true);
    if (contactNoted.current) return;
    contactNoted.current = true;
    setMessages((m) => [
      ...m,
      {
        role: 'assistant',
        content:
          '잠깐, 중요한 안내예요. 대화창에 적으신 번호는 접수가 안 돼요. 바로 아래 열어 드린 칸에 성함과 함께 남겨 주셔야 원장님께 전달돼요.' +
          (phone ? ' 번호는 미리 채워 뒀어요.' : ''),
        expression: 'explain',
      },
    ]);
  }

  async function send(text: string) {
    const content = text.trim().slice(0, 800);
    if (!content || pending || sendingRef.current) return;
    sendingRef.current = true; // 두 경로가 동시에 불러도 한 번만 보내는 잠금
    if (taRef.current) taRef.current.value = ''; // 비제어 입력 — 전송 즉시 직접 비운다
    const phoneInText = extractPhone(content);
    const next: Msg[] = [...messages, { role: 'user', content }];
    setMessages(next);
    setPending(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          messages: next.slice(-12).map((m) => ({ role: m.role, content: m.content })),
          officeOpen: office,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as {
        ok: boolean;
        reply?: string;
        expression?: Expression;
        phoneDetected?: boolean;
      };
      if (!data.ok || !data.reply) throw new Error('bad');
      setMessages((m) => [...m, { role: 'assistant', content: data.reply!, expression: data.expression || 'base' }]);
      if (phoneInText || data.phoneDetected) noteContact(phoneInText);
    } catch {
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          content: `연결이 잠깐 불안정하네요. 급하시면 전화 ${PHONE}로 연락 주시고, 아래 "상담 신청하기"로 성함과 연락처를 남겨 주시면 원장님이 확인하는 대로 연락드릴게요.`,
          expression: 'calm',
        },
      ]);
      if (phoneInText) noteContact(phoneInText);
    } finally {
      sendingRef.current = false;
      setPending(false);
    }
  }
  const sendRef = useRef(send);
  sendRef.current = send;

  // 전송 이벤트를 네이티브 리스너로 받는다 — 답변 타이핑 연출(24ms 간격 리렌더) 중에는
  // React 합성 이벤트가 유실되어 Enter·버튼이 조용히 무시되는 사고가 있었다.
  // 네이티브 리스너는 리렌더와 무관하게 동작하고, 값은 화면(textarea)에서 직접 읽는다.
  useEffect(() => {
    if (!open) return;
    const ta = taRef.current;
    const form = formRef.current;
    if (!ta || !form) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        void sendRef.current(ta.value);
      }
    };
    const onSubmit = (e: Event) => {
      e.preventDefault();
      void sendRef.current(ta.value);
    };
    ta.addEventListener('keydown', onKey);
    form.addEventListener('submit', onSubmit);
    return () => {
      ta.removeEventListener('keydown', onKey);
      form.removeEventListener('submit', onSubmit);
    };
  }, [open]);

  if (!mounted) return null;

  const expression: Expression =
    ([...messages].reverse().find((m) => m.role === 'assistant')?.expression as Expression) || 'base';
  const showVideo = !reduced && expression === 'base';
  const hasUserMsg = messages.some((m) => m.role === 'user');

  return (
    <>
      {/* 플로팅 아바타 + 먼저 건네는 말풍선 */}
      {peek && !open && !nearContact && (
        <div className="iroom-dock">
          {bubble && (
            <div className="iroom-bubble" role="dialog" aria-label="이룸쌤의 인사">
              {/* 축소 버튼 — 말풍선만 접는다(캐릭터를 끄는 스위치가 아니다).
                  폰에서 말풍선이 아래 버튼을 가릴 때 손님이 바로 치울 수 있어야 한다. */}
              <button
                className="iroom-bubble-hide"
                onClick={() => setBubble(false)}
                aria-label="말풍선 접기"
                title="접기"
              >
                ⌄
              </button>
              <p className="iroom-bubble-name">이룸쌤 · 이룸수학 상담실장</p>
              <p className="iroom-bubble-text">
                {greeting.current.slice(0, bubbleTyped)}
                {bubbleTyped < greeting.current.length && <span className="iroom-caret" />}
              </p>
              <div className="iroom-bubble-actions">
                <button className="iroom-btn-talk" onClick={openChat}>
                  대화하기
                </button>
              </div>
            </div>
          )}
          <button className="iroom-avatar" onClick={openChat} aria-label="이룸쌤과 대화하기">
            {showVideo ? (
              <video src="/iroom/iroom-idle.mp4" poster={IMG.base} autoPlay muted loop playsInline />
            ) : (
              <img src={IMG[expression]} alt="" width={480} height={640} />
            )}
            <span className="iroom-dot" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* 대화 패널 — 화면 가운데 모달이 아니라 우하단 고정 패널(사이트를 계속 둘러보게) */}
      {open && (
        <div className="iroom-panel" role="dialog" aria-label="이룸쌤 상담 대화">
          <div className="iroom-head">
            <div className="iroom-figure" key={expression}>
              {showVideo ? (
                <video src="/iroom/iroom-idle.mp4" poster={IMG.base} autoPlay muted loop playsInline />
              ) : (
                <img src={IMG[expression]} alt="" width={480} height={640} />
              )}
            </div>
            <div className="iroom-head-txt">
              <strong>이룸쌤</strong>
              <span>이룸수학 상담실장</span>
            </div>
            <a className="iroom-call" href={`tel:${PHONE.replace(/-/g, '')}`} aria-label="전화 걸기">
              전화
            </a>
            {/* 축소 — 대화는 그대로 남고 아바타만 남긴다(다시 누르면 이어서 이야기할 수 있다) */}
            <button
              className="iroom-close"
              onClick={() => {
                relayNow(); // 접수한 손님의 이어진 대화를 접는 시점에 보고
                setOpen(false);
              }}
              aria-label="대화창 접기"
              title="접기 (대화는 그대로 남아요)"
            >
              ⌄
            </button>
          </div>
          <p className="iroom-privacy">대화는 이 기기에만 남아요 · 주민번호·주소는 적지 마세요</p>

          <div className="iroom-list" ref={listRef} role="log" aria-live="polite">
            {messages.map((m, i) => {
              const isLast = i === messages.length - 1;
              const text = m.role === 'assistant' && isLast ? m.content.slice(0, typed) : m.content;
              return (
                <div key={i} className={`iroom-row ${m.role}`}>
                  {m.role === 'assistant' && (
                    <img className="iroom-mini" src={IMG[m.expression || 'base']} alt="" width={480} height={640} />
                  )}
                  <div className="iroom-msg">{text}</div>
                </div>
              );
            })}

            {pending && (
              <div className="iroom-row assistant">
                <img className="iroom-mini" src={IMG[expression]} alt="" width={480} height={640} />
                <div className="iroom-msg iroom-typing">
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            )}

            {!hasUserMsg && !pending && (
              <div className="iroom-chips">
                {CHIPS.map((c) => (
                  <button key={c} onClick={() => void send(c)}>
                    {c}
                  </button>
                ))}
              </div>
            )}

            {leadOpen && (
              <div className="iroom-lead">
                <QuickLead
                  via="이룸쌤 챗봇"
                  key={prefillPhone}
                  initialPhone={prefillPhone}
                  transcript={messages
                    .map((m) => (m.role === 'user' ? '손님: ' : '이룸쌤: ') + m.content)
                    .join('\n')}
                  onDone={startRelay}
                />
              </div>
            )}
          </div>

          <div className="iroom-foot">
            <button
              className="iroom-lead-toggle"
              onClick={() => {
                setLeadOpen((v) => !v);
                scrollDown();
              }}
            >
              {leadOpen ? '입력칸 닫기' : '상담 신청하기'}
            </button>
            <form ref={formRef} className="iroom-input">
              <textarea
                ref={taRef}
                defaultValue=""
                maxLength={800}
                rows={1}
                placeholder="편하게 물어보세요"
                aria-label="이룸쌤에게 보낼 메시지"
              />
              {/* disabled 판정에 입력 상태를 쓰지 않는다 — 상태가 늦어도 실제 값은 폼 제출에서 읽는다 */}
              <button type="submit" disabled={pending} aria-label="보내기">
                ↑
              </button>
            </form>
            <p className="iroom-disclaimer">
              이룸수학 상담 안내 챗봇입니다. 학습 진단과 반 배정은 배수연 원장님이 직접 상담해 드립니다.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
