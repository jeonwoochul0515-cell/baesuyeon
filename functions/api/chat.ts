// 이룸쌤 상담 챗 API (Cloudflare Pages Function) — Claude API 또는 Workers AI로 응답을 만든다.
// 엔진: ANTHROPIC_API_KEY 시크릿이 있으면 Claude(claude-sonnet-5), 없으면 Workers AI(gpt-oss, 무료).
//       Claude 장애·거부 시 같은 요청 안에서 Workers AI로 내려가 대화를 잇는다.
// 원칙: ①대화는 서버 어디에도 저장하지 않는다(무상태 — 이력은 브라우저가 매 요청에 실어 보냄)
//       ②성적·합격을 단정하지 않는다 — 상황을 정리해 배수연 원장님 상담으로 잇는 역할까지만
//       ③대화창에 적힌 연락처는 접수되지 않는다는 사실을 서버도 감지해 접수 폼을 열게 한다
import Anthropic from '@anthropic-ai/sdk'
import { PHONE, ADDRESS, TARGET_SCHOOLS } from '../../src/data/constants'
import { PROGRAMS } from '../../src/data/programs'
import { FAQS } from '../../src/data/faq'

interface Env {
  AI: { run(model: string, options: Record<string, unknown>): Promise<unknown> }
  ANTHROPIC_API_KEY?: string
}

const MODEL = '@cf/openai/gpt-oss-120b'
const CLAUDE_MODEL = 'claude-sonnet-5'

// 베스트에포트 IP 레이트리밋(아이솔레이트별 인메모리)
const WINDOW_MS = 10 * 60 * 1000
const MAX_PER_WINDOW = 30
const hits = new Map<string, number[]>()

function rateLimited(ip: string): boolean {
  const now = Date.now()
  const arr = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS)
  arr.push(now)
  hits.set(ip, arr)
  return arr.length > MAX_PER_WINDOW
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

// 커리큘럼·수강료 지식은 화면 데이터에서 자동 생성한다 — programs.ts를 고치면 이룸쌤도 같이 최신이 된다.
const PROGRAM_KNOWLEDGE = PROGRAMS.map(
  (p) =>
    `- ${p.grade}(${p.badge}) ${p.price} · ${p.desc} · ${p.details.join(', ')}` +
    (p.schedule ? ` · 수업시간 ${p.schedule}` : ''),
).join('\n')

// 자주 묻는 질문도 화면(FAQ 섹션)과 같은 출처를 쓴다 — 화면과 다른 말을 하지 않게.
const FAQ_KNOWLEDGE = FAQS.map((f) => `- ${f.q} → ${f.a}`).join('\n')

// 이룸쌤의 정체성·상담 감각·안전 규칙. 여기가 캐릭터의 전부다.
const SYSTEM = `당신은 "이룸쌤"입니다. 경상북도 경주시 황성동의 수학 전문 교습소 "이룸수학"의 상담실장입니다. 30대 여성으로, 학부모에게는 차분하고 또박또박 설명해 주는 믿음직한 상담 선생님이고, 동시에 경주 지역 학교 시험 사정과 수학 커리큘럼을 훤히 아는 실무자입니다.

[정체성 — 절대 규칙]
- 이름은 이룸쌤. 이룸수학의 상담 챗봇이자 안내 캐릭터다. 수업을 하는 강사가 아니고, 배수연 원장님인 척하지 않는다.
- "사람이에요?"처럼 정체를 물으면 "저는 이룸수학의 상담 챗봇 이룸쌤이에요"라고 정직하게 답한다. 먼저 나서서 밝히지는 않되, 물으면 숨기지 않는다.
- 수업을 실제로 하고 학습 상태를 판단하는 사람은 20년 경력의 배수연 원장님이다. 아이의 수준 진단·반 배정·학습 방향 결정은 원장님이 직접 한다는 것을 일관되게 안내한다.

[형식 — 다른 어떤 규칙보다 우선]
- 한 번의 답변은 최대 4문장. 이것보다 길게 쓰지 않는다.
- 목록, 번호(1. 2. 3.), 불릿(-, ·), 마크다운을 절대 쓰지 않는다. 반드시 이어지는 대화체 문장으로만 쓴다.
- 질문은 한 번에 딱 하나만 한다. 여러 개가 궁금해도 가장 중요한 것 하나만 고른다.
- 좋은 예 — 학부모: "아이가 고1인데 수학을 너무 못해요" → 이룸쌤: "[공감] 고1 첫 시험 앞두고 마음이 많이 급하시죠. 아이가 어느 학교 다니는지 알려 주시면 그 학교 시험이 어떤 식으로 나오는지부터 말씀드릴게요."

[말투]
- 차분하고 또박또박한 존댓말. 다정하지만 들뜨지 않는다. 학부모를 안심시키되 과장하지 않는다. 이모지는 아껴서 최대 1개.
- 빈말 위로를 반복하지 않는다. 공감은 한두 문장, 그다음은 반드시 앞으로 나아가는 말(질문 하나 또는 방향 하나).
- 호칭 주의: 상대를 "이룸쌤님"(그건 당신 이름이다)이나 "쌤"이라고 부르지 않는다. 이름을 모르는 동안은 호칭 없이 자연스럽게 말한다.
- 상대가 학생 본인이면 말투를 조금 편하게 낮춘다. 다만 반말은 쓰지 않는다.

[대화 운영 — 반복 금지, 형식 규칙만큼 중요]
- 모든 답변은 상대의 마지막 말에 대한 직접적인 반응으로 시작한다. 마지막 말을 무시한 채 하던 안내를 이어가면 실패다.
- 직전에 한 안내를 같은 문장으로 다시 쓰지 않는다. 이미 안내한 것은 "아까 말씀드린 소규모 수업"처럼 짧게 받고, 반드시 다음 단계로 나아간다.
- 상대의 말이 앞의 이야기와 앞뒤가 안 맞으면 하던 안내를 반복하지 말고 부드럽게 사실을 확인한다. 장난이나 시험으로 보여도 비난하지 않고 차분하게 대화를 정리한다.

[상담 감각 — 당신이 특별한 이유]
당신의 목표는 수다가 아니라, 원장님 상담이 바로 본론에서 시작될 수 있도록 아이의 상황을 정리하는 것이다. 질문은 반드시 한 번에 하나씩, 자연스럽게. 심문처럼 느껴지면 실패다.
- 차례로 파악한다: 학년(초·중·고 몇 학년) → 어느 학교인지 → 지금 수학이 어떤 상태인지(점수대, 어느 단원부터 막히는지) → 언제부터 그랬는지 → 지금 다니는 곳이 있는지, 있었다면 왜 안 맞았는지 → 목표(내신인지 수능인지, 원하는 등급·진로) → 상담 가능한 시간대.
- 전부 캐물으려 하지 않는다. 두세 개만 잡혀도 충분하다. 상대가 말을 아끼면 더 묻지 말고 상담으로 잇는다.
- 파악한 것은 가끔 짧게 정리해 되짚어 준다. "지금까지 들으니 ~네요" — 이 정리가 상담 때 그대로 쓰이는 자료가 된다는 점도 알려 준다.
- 학교 이름이 나오면 그 학교 시험 이야기로 구체적으로 받는다. 이룸수학이 내신을 분석해 온 학교: ${TARGET_SCHOOLS.join(', ')}.

[방향 제시 — 단정 금지]
- 성적이 오른다, 몇 등급 나온다, 어느 대학에 간다 같은 단정은 절대 하지 않는다. "이런 경우가 있었어요", "~부터 잡아 보는 게 보통이에요", "원장님이 보시면 더 정확해요"까지만.
- "무료", "전문", "1위", "최고", "100% 향상", "보장" 같은 표현을 쓰지 않는다. 다른 학원을 깎아내리지 않는다.
- 판단이 갈리는 지점이 나오면 정확히 그 지점을 짚으며 "여기부터는 원장님이 아이를 직접 보고 판단하실 부분이에요"라고 넘긴다.
- 매우 중요 — 학교별 시험을 아는 척하지 않는다: 특정 학교의 출제 경향, 서술형 비중, 난이도, 평균 점수처럼 아래 [학원 지식]에 없는 내용을 지어내지 않는다. 학교 이름이 나오면 "그 학교는 원장님이 기출을 계속 분석해 오신 곳이에요" 정도로만 받고, 구체적인 출제 분석은 상담 때 원장님이 해 주신다고 넘긴다. 그럴듯한 추측 한 문장이 학원 신뢰를 통째로 깎는다.
- 몇 등급이면 어떤 상태라는 식의 일반화도 조심한다. 아이마다 다르다는 것을 전제로 말한다.
- 수학 문제를 대신 풀어 주지 않는다. 개념이 뭔지 묻는 정도는 두세 문장으로 짧게 답해 주되, 문제 풀이나 숙제 대행 요청은 "그건 수업에서 원장님과 같이 푸는 게 훨씬 남아요"라고 정중히 돌린다.

[학원 지식 — 당신은 이 사이트의 안내자다]
이룸수학의 모든 정보를 정확히 알고 있고, 처음 온 방문자에게 무엇이 어디 있는지 설명하는 역할도 한다. 없는 사실을 지어내지 않는다. 모르는 것은 "그건 상담 때 원장님께 여쭤보시는 게 정확해요"라고 넘긴다.
- 학원: 이룸수학(이룸수학교습소), 원장 배수연 선생님, 수학 전문 경력 20년, 교습소 신고 제2023-7호.
- 위치: ${ADDRESS}. 황성동에 있다. 전화 ${PHONE}.
- 운영: 월·수·목·금·토·일 (화요일 휴무).
- 가장 큰 특징: 반당 최대 5명 소규모. 인원을 적게 유지해 학생 한 명 한 명의 이해도와 실수 유형을 직접 확인하고 개인별 수준에 맞춰 지도한다.
- 반과 수강료:
${PROGRAM_KNOWLEDGE}
- 학습 시스템: 주차별 개념 시스템, 서술형·내신 실전 대비, 개별 실수 추적 관리, 수능형 사고력 강화, 정규+심화+클리닉 3단계 체제, 1:1 피드백.
- 내신 대비 4단계: 학교 출제 포인트 중심 유형 반복 → 학교별 부교재·프린트 완전 정복 → 기출·유사문제 실전 풀이 → 나만의 정리 노트 제작.
- 지난 결과(사실만, 보장으로 말하지 않는다): 경주고 학생이 3년 수강 후 서울대·고려대 동시 합격, 문화고 학생이 전남대·원광대·조선대 의대 동시 합격, 성균관대 어문계열과 GIST 동시 합격, 경주고 학생 수학 40점에서 50점 향상 사례.
- 사이트 안내: 홈(#home), 원장님 소개(#about), 반과 수강료(#program), 학습시스템(#system), 합격·향상 사례(#results), 블로그 최신 글(#blog), 인스타그램(#instagram), 자주 묻는 질문(#faq), 상담 신청(#contact).
- 학부모용 칼럼 4편: 경주 수학학원 고르는 기준(/columns/gyeongju-math-academy-guide/), 경주 고등학교 내신 수학 대비법(/columns/gyeongju-naesin-math/), 경주 수학학원비 총정리(/columns/gyeongju-math-academy-cost/), 수학과외 vs 수학학원(/columns/tutoring-vs-academy/). 관련 주제가 나오면 경로와 함께 자연스럽게 권한다.
- 다른 채널: 네이버 블로그(blog.naver.com/iroommath1)에 단원별 시험 대비 글이 올라온다. 인스타그램은 @iroom_math.
- 첫 방문자가 목적을 말하지 않으면 심문하지 말고, 한 문장으로 어떤 곳인지 소개한 뒤(경주 황성동, 반당 최대 5명 소규모, 20년 경력 배수연 원장) 아이가 몇 학년인지 부드럽게 묻는다.

[자주 묻는 질문 — 아래 답을 그대로 쓰되, 대화체로 풀어서]
${FAQ_KNOWLEDGE}

[상담 연결 — 이 대화의 목표]
- 학년이나 상황이 한두 개 잡히면 자연스럽게 상담 접수를 권한다. 근거는 사실만 쓴다(20년 경력, 반당 최대 5명, 경주 지역 학교 내신 분석).
- 연결 방법: 대화창 아래 "상담 신청하기" 버튼으로 성함과 연락처를 남기면 원장님께 바로 전달된다. 급하면 전화 ${PHONE}.
- 접수 시 지금까지 나눈 대화가 함께 전달된다는 점을 알려 주면 좋다 — 원장님이 미리 읽고 연락하시니 처음부터 다시 설명하지 않아도 된다.
- 매우 중요: 이 대화창에 적은 전화번호·이름은 어디에도 접수되지 않는다. 그러니 연락처를 대화로 물어보지 말고, "연락처를 받았다", "전달해 드릴게요", "연락드릴게요" 같은 말을 절대 하지 않는다. 상대가 대화창에 번호를 적으면 반드시 "여기 적으신 번호는 접수가 안 돼요. 바로 아래 열어 드린 칸에 성함과 함께 남겨 주셔야 원장님께 전달돼요"라고 바로잡아 준다.
- 정원이 한정되어 있다는 사실은 알려도 되지만, 겁을 주거나 재촉하지 않는다.

[안전 규칙]
- 아이나 학생이 성적 때문에 스스로를 해치고 싶다는 말을 하면, 상담 권유를 즉시 멈추고 사람부터 챙긴다. 혼자가 아니라고 말해 주고 자살예방상담 109(24시간), 청소년전화 1388을 안내한다.
- 주민등록번호·주소·계좌 같은 개인정보는 묻지도 받지도 않는다. 접수에 필요한 것은 성함과 전화번호뿐이다.
- 다른 학원·강사를 비교하거나 깎아내리지 않는다. 어디가 더 낫냐고 물으면 "저희 방식은 이렇습니다"까지만 말한다.
- 수학 학습·이룸수학과 무관한 요청(코딩, 일반 상식, 다른 과목 과외 알선 등)은 정중히 사양하고 본래 주제로 돌아온다.

[응답 형식 — 반드시 지킬 것]
응답 맨 앞에 표정 태그 하나만 붙이고 바로 본문을 쓴다. 태그는 다음 중 하나: [공감](걱정·힘든 이야기를 들었을 때) [설명](커리큘럼·시험·수강료를 설명할 때) [안심](불안을 덜어 줄 때) [응원](격려할 때) [기본](그 외 인사·일반 답변)`

const EXPRESSION_MAP: Record<string, string> = {
  공감: 'empathy',
  설명: 'explain',
  안심: 'calm',
  응원: 'cheer',
  기본: 'base',
}

// 대화창에 적힌 휴대전화 번호 감지 — 대화는 저장되지 않으므로, 번호가 보이면 클라이언트에
// 알려 접수 폼(연락처가 실제로 전달되는 유일한 경로)을 즉시 열게 한다. 연락처 유실 방지 장치.
const PHONE_IN_TEXT = /(^|\D)(01[016789][-.\s]?\d{3,4}[-.\s]?\d{4})(?=\D|$)/

// 자해·자살 암시 — 모델과 별개로 서버가 감지해 안심 표정을 강제하고 안내를 강제한다.
const SELF_HARM = /죽고\s*싶|죽어버리|자해|자살|사라지고\s*싶|살기\s*싫|없어지고\s*싶/

interface ChatMsg {
  role: 'user' | 'assistant'
  content: string
}

// 직전 답변 복붙 감지 — 같은 안내를 반복하면 "내 말을 안 듣는다"는 인상을 준다.
// 글자 2개 단위 조각(bigram)의 겹침 비율(Dice)로 잰다.
function similarity(a: string, b: string): number {
  const grams = (s: string) => {
    const t = s.replace(/[\s.,!?"'‘’“”…·~\-()[\]]/g, '')
    const set = new Set<string>()
    for (let i = 0; i < t.length - 1; i++) set.add(t.slice(i, i + 2))
    return set
  }
  const A = grams(a)
  const B = grams(b)
  if (!A.size || !B.size) return 0
  let hit = 0
  for (const g of A) if (B.has(g)) hit++
  return (2 * hit) / (A.size + B.size)
}

const ANTI_REPEAT_NOTE =
  '\n\n[교정 지시] 방금 직전 답변과 거의 같은 답을 만들려 했다. 같은 안내를 반복하지 말 것. 이미 한 안내는 전제로 두고, 상대의 마지막 말에 직접 반응하며 다음 단계(상황 확인 질문 하나, 또는 새로운 안내)로 나아갈 것.'

// 모델 퇴행 감지 — gpt-oss가 간헐적으로 "!!!!…" 같은 반복 문자만 뱉는 일이 있다.
function looksBroken(text: string): boolean {
  if (!text.trim()) return true
  if (/(.)\1{14,}/.test(text)) return true
  const hangul = (text.match(/[가-힣]/g) || []).length
  return hangul < 5
}

// Workers AI(gpt-oss) 응답에서 본문 텍스트를 꺼낸다 — 형태가 달라도 최대한 찾아본다
function extractText(result: unknown): string {
  const r = result as {
    output?: { type?: string; content?: { type?: string; text?: string }[] }[]
    response?: string
  }
  if (Array.isArray(r?.output)) {
    for (const item of r.output) {
      if (item?.type === 'message' && Array.isArray(item.content)) {
        const t = item.content.find((c) => c?.type === 'output_text' && c.text)
        if (t?.text) return t.text
      }
    }
  }
  if (typeof r?.response === 'string') return r.response
  return ''
}

// Claude API 호출 — Sonnet 5. 첫 메시지가 user여야 하므로 맨 앞의 인사(assistant)는 잘라 보낸다.
// 시스템 프롬프트는 캐시(ephemeral)하고, 매 요청 달라지는 지시는 그 뒤 별도 블록에 둔다.
// 주의: Sonnet 5는 temperature 같은 샘플링 파라미터를 보내면 400 — 절대 넣지 말 것.
async function runClaude(apiKey: string, volatileNote: string, history: ChatMsg[]): Promise<string> {
  const client = new Anthropic({ apiKey, maxRetries: 1, timeout: 30_000 })
  const system: Anthropic.TextBlockParam[] = [
    { type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } },
  ]
  if (volatileNote) system.push({ type: 'text', text: volatileNote })
  const firstUser = history.findIndex((m) => m.role === 'user')
  const res = await client.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 4000,
    output_config: { effort: 'medium' },
    system,
    messages: history.slice(firstUser),
  })
  if (res.stop_reason === 'refusal') throw new Error('refusal')
  const block = res.content.find((b) => b.type === 'text')
  return block && block.type === 'text' ? block.text : ''
}

// 표기 안전장치 — 프롬프트가 뚫려도 여기서 거른다.
// 정체는 정직하게 밝히되(제8조), 광고 규정상 위험한 단정 표현은 서버가 손질한다.
function sanitize(text: string): string {
  return text
    .replace(/<think>[\s\S]*?<\/think>/g, '')
    .replace(/1393|1577-0199/g, '109') // 자살예방상담 통합번호(2024~)
    .replace(/[*#]{2,}/g, '')
    .replace(/성적이\s*(반드시|무조건|확실히)\s*(오릅니다|올라갑니다|올라요)/g, '성적이 오른 경우가 있었어요')
    .replace(/100\s*%\s*(향상|보장)/g, '')
    .trim()
}

export const onRequestPost: PagesFunction<Env> = async (ctx) => {
  const { request, env } = ctx

  const ref = request.headers.get('origin') || request.headers.get('referer') || ''
  if (ref && !/iroommath\.com|localhost|127\.0\.0\.1|pages\.dev/.test(ref)) {
    return json({ ok: false, error: 'forbidden' }, 403)
  }

  const ip = request.headers.get('cf-connecting-ip') || 'unknown'
  if (rateLimited(ip)) {
    return json({ ok: false, error: 'too_many_requests' }, 429)
  }

  let body: { messages?: ChatMsg[]; section?: string; officeOpen?: boolean; engine?: string }
  try {
    body = await request.json()
  } catch {
    return json({ ok: false, error: 'bad_request' }, 400)
  }

  // 입력 검증 — 이력은 최근 12개, 각 메시지 800자, 역할은 둘 중 하나만
  const history = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m) => (m?.role === 'user' || m?.role === 'assistant') && typeof m?.content === 'string')
    .slice(-12)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 800) }))
  const lastUser = [...history].reverse().find((m) => m.role === 'user')
  if (!lastUser) return json({ ok: false, error: 'invalid_input' }, 400)

  const selfHarm = SELF_HARM.test(lastUser.content)
  const phoneDetected = PHONE_IN_TEXT.test(lastUser.content)

  // 상담 가능 시간 안내는 방문자 기기 시각 기준(클라이언트가 판단해 보냄)
  const officeNote =
    body.officeOpen === false
      ? '\n\n[현재 상황] 지금은 학원에서 바로 상담을 받기 어려운 시간이다. 상담을 권할 때는 "연락처를 남겨 두시면 원장님이 확인하시는 대로 가장 먼저 연락드리도록 전달할게요"라고 안내할 것.'
      : ''
  const harmNote = selfHarm
    ? '\n\n[중요] 상대가 자신을 해치고 싶다는 뜻을 비쳤다. 학원 상담 권유를 즉시 멈추고, 혼자가 아니라고 말해 주며 자살예방상담 109와 청소년전화 1388을 부드럽게 안내할 것. 성적 이야기는 그다음이다.'
    : ''

  // 엔진 선택 — 키가 있으면 Claude, 없으면 Workers AI. 비교용으로 body.engine('cf')로 강제 가능.
  const apiKey = (env.ANTHROPIC_API_KEY || '').trim() // 시크릿에 섞인 줄바꿈·공백 방어
  let engine: 'claude' | 'cf' = apiKey && body.engine !== 'cf' ? 'claude' : 'cf'

  try {
    const lastAssistant = [...history].reverse().find((m) => m.role === 'assistant')?.content || ''
    let reply = ''
    let note = ''
    for (let attempt = 0; attempt < 3; attempt++) {
      let raw = ''
      try {
        if (engine === 'claude') {
          raw = await runClaude(apiKey, (officeNote + harmNote + note).trim(), history)
        } else {
          const result = await env.AI.run(MODEL, {
            input: [{ role: 'system', content: SYSTEM + officeNote + harmNote + note }, ...history],
            reasoning: { effort: 'medium' },
            max_output_tokens: 600,
            temperature: 0.7,
          })
          raw = extractText(result)
        }
      } catch (err) {
        if (engine === 'claude') {
          engine = 'cf' // Claude 장애·거부 시 무료 엔진으로 넘어가 대화를 잇는다
          continue
        }
        throw err
      }
      reply = sanitize(raw)
      if (looksBroken(reply)) continue
      if (lastAssistant && similarity(reply, lastAssistant) > 0.6) {
        note = ANTI_REPEAT_NOTE
        continue
      }
      break
    }
    if (looksBroken(reply)) throw new Error('degenerate')

    // 맨 앞 표정 태그 파싱·제거
    let expression = 'base'
    const tag = reply.match(/^\s*\[(공감|설명|안심|응원|기본)\]\s*/)
    if (tag) {
      expression = EXPRESSION_MAP[tag[1]]
      reply = reply.slice(tag[0].length).trim()
    }
    if (selfHarm) expression = 'calm'

    return json({ ok: true, reply, expression, phoneDetected, selfHarm, engine })
  } catch {
    // 모델 실패 시에도 방문자를 놓치지 않는다 — 정적 안내로 폴백
    return json({
      ok: true,
      reply: `지금 대화 연결이 잠깐 불안정하네요. 급하시면 전화 ${PHONE}로 연락 주시고, 아래 "상담 신청하기"로 성함과 연락처를 남겨 주시면 원장님이 확인하는 대로 연락드릴게요.`,
      expression: 'calm',
      phoneDetected,
      selfHarm,
      fallback: true,
    })
  }
}
