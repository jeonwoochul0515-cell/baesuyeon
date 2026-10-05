// 상담 접수 API (Cloudflare Pages Function) — 원장님 휴대폰으로 문자 알림을 보낸다.
// 대화창의 "상담 신청하기"와 홈 화면의 "온라인 상담 신청" 폼이 둘 다 이 경로를 쓴다.
//
// 문자에는 이름·연락처·학년·유입경로에 더해 **이룸쌤과 나눈 대화의 요약과 전문**이 들어간다
// (사용자 확정 방침 2026-09-02). 요약은 엔진이 만들고, 실패하면 기계적 요약으로 대체한다.
//
// ⚠ 가짜 성공 응답 금지: 문자가 실제로 나갔을 때만 ok로 응답한다. 전달에 실패했는데
//    "접수되었습니다"를 띄우는 순간 연락처가 소리 없이 사라진다.
import Anthropic from '@anthropic-ai/sdk'
import { sendSms, fitToLms } from './_sms'
import type { SmsEnv } from './_sms'

interface Env extends SmsEnv {
  AI?: { run(model: string, options: Record<string, unknown>): Promise<unknown> }
  ANTHROPIC_API_KEY?: string
  TALLY_TOKEN?: string // 중앙접수함 /api/tally 열쇠 — 접수 '건수'만 보낸다(손님 정보 없음)
}

// 중앙접수함(청송law 운영) 일일 보고용 건수 알림. 손님 정보는 보내지 않는다 — 학부모 정보는 원장님 문자로만 간다.
// 실패해도 접수 결과에는 영향이 없다(보고 숫자 하나가 빠질 뿐).
async function tally(env: Env): Promise<void> {
  if (!env.TALLY_TOKEN) return
  try {
    await fetch('https://ha-jung-woo.com/api/tally', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-tally-token': env.TALLY_TOKEN },
      body: JSON.stringify({ site: '아이룸수학', kind: 'consult' }),
      signal: AbortSignal.timeout(5000),
    })
  } catch {
    /* 보고 숫자만 빠진다 */
  }
}

// 베스트에포트 IP 레이트리밋(아이솔레이트별 인메모리)
const WINDOW_MS = 10 * 60 * 1000
const MAX_PER_WINDOW = 5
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

const SUMMARY_PROMPT = `아래는 수학학원 홈페이지의 상담 챗봇 "이룸쌤"과 방문자가 나눈 대화다.
학원 원장이 전화를 걸기 전에 30초 안에 훑어볼 수 있도록 요약하라.

규칙:
- 3~5줄. 각 줄은 짧은 문장 하나. 번호나 불릿 기호는 쓰지 않는다.
- 사실만 쓴다. 대화에 없는 내용을 지어내지 않는다. 모르는 항목은 그 줄을 아예 쓰지 않는다.
- 우선 담을 것: 학년, 학교, 지금 수학 상태(점수·막히는 단원), 언제부터인지, 다니던 곳, 목표, 상담 희망 시간.
- 마지막 줄에 통화에서 먼저 확인하면 좋을 것을 한 가지 적는다.
- 평가나 조언은 쓰지 않는다.`

// 대화 요약 — Claude가 있으면 Claude, 없으면 Workers AI. 둘 다 실패하면 빈 문자열.
async function summarize(env: Env, chat: string): Promise<string> {
  const text = chat.slice(0, 6000)
  const apiKey = (env.ANTHROPIC_API_KEY || '').trim()
  if (apiKey) {
    try {
      const client = new Anthropic({ apiKey, maxRetries: 0, timeout: 12_000 })
      const res = await client.messages.create({
        model: 'claude-sonnet-5',
        max_tokens: 700,
        output_config: { effort: 'low' },
        system: SUMMARY_PROMPT,
        messages: [{ role: 'user', content: text }],
      })
      const block = res.content.find((b) => b.type === 'text')
      if (block && block.type === 'text') return block.text.trim()
    } catch {
      /* 아래 Workers AI로 내려간다 */
    }
  }
  if (env.AI) {
    try {
      const result = (await env.AI.run('@cf/openai/gpt-oss-120b', {
        input: [
          { role: 'system', content: SUMMARY_PROMPT },
          { role: 'user', content: text },
        ],
        max_output_tokens: 400,
      })) as {
        output?: { type?: string; content?: { type?: string; text?: string }[] }[]
        response?: string
      }
      if (Array.isArray(result?.output)) {
        for (const item of result.output) {
          if (item?.type === 'message' && Array.isArray(item.content)) {
            const t = item.content.find((c) => c?.type === 'output_text' && c.text)
            if (t?.text) return t.text.trim()
          }
        }
      }
      if (typeof result?.response === 'string') return result.response.trim()
    } catch {
      /* 요약 없이 진행 */
    }
  }
  return ''
}

// 엔진이 죽어도 원장님이 맥락을 잃지 않게 — 대화에서 손님 발언만 뽑아 기계적으로 간추린다.
function fallbackSummary(chat: string): string {
  const lines = chat
    .split('\n')
    .filter((l) => l.startsWith('손님:'))
    .map((l) => l.replace(/^손님:\s*/, '').trim())
    .filter(Boolean)
  if (!lines.length) return ''
  const head = lines.slice(0, 3).join(' / ')
  return `(자동요약 실패 — 손님이 한 말 앞부분) ${head}`.slice(0, 300)
}

export const onRequestPost: PagesFunction<Env> = async (ctx) => {
  const { request, env } = ctx

  // Origin/Referer 화이트리스트
  const ref = request.headers.get('origin') || request.headers.get('referer') || ''
  if (ref && !/iroommath\.com|localhost|127\.0\.0\.1|pages\.dev/.test(ref)) {
    return json({ ok: false, error: 'forbidden' }, 403)
  }

  const ip = request.headers.get('cf-connecting-ip') || 'unknown'
  if (rateLimited(ip)) {
    return json({ ok: false, error: 'too_many_requests' }, 429)
  }

  let body: Record<string, string>
  try {
    body = await request.json()
  } catch {
    return json({ ok: false, error: 'bad_request' }, 400)
  }

  // 허니팟: 채워져 있으면 조용히 성공 처리(봇)
  if (body.company || body.website2) return json({ ok: true, notified: false })

  // 개행 제거·길이 제한 — 무제한 이름이 문자 본문의 '연락처:' 줄을 위조하는 것을 막는다
  const oneLine = (v: unknown, n: number) =>
    String(v ?? '')
      .replace(/[\r\n]/g, ' ')
      .trim()
      .slice(0, n)

  const name = oneLine(body.name, 20)
  const phone = String(body.phone || '').replace(/[^0-9]/g, '')
  // 휴대폰 형식 검증 — 자릿수만 세면 0000000000 같은 가짜 번호가 통과한다
  if (name.length < 2 || !/^01[0-9]{8,9}$/.test(phone)) {
    return json({ ok: false, error: 'invalid_input' }, 400)
  }

  const grade = oneLine(body.grade, 20)
  const message = oneLine(body.message, 300)
  const via = oneLine(body.via, 40)
  const source = [via, summarizeAttr(body.attr)].filter(Boolean).join(' · ')
  // 이룸쌤 대화 전문 — 접수 폼에서 수집·이용 동의를 받은 항목이다(개인정보처리방침 고지 대상)
  const chat = String(body.chat || '')
    .replace(/\r/g, '')
    .trim()
    .slice(0, 6000)

  // 요약은 문자를 보내기 전에 만든다. 늦어도 12초 안에 끝나고, 실패하면 기계적 요약으로 대체.
  let summary = ''
  if (chat.length > 40) {
    summary = await summarize(env, chat)
    if (!summary) summary = fallbackSummary(chat)
  }

  const head =
    `[이룸수학] 새 상담 접수\n` +
    `이름: ${name}\n` +
    `연락처: ${phone}\n` +
    (grade ? `학년: ${grade}\n` : '') +
    (message ? `남긴 말: ${message}\n` : '') +
    (source ? `유입경로: ${source}\n` : '')

  const text =
    head +
    (summary ? `\n[대화 요약]\n${summary}\n` : '') +
    (chat ? `\n[이룸쌤 대화 전문]\n${chat}` : '\n가급적 빠르게 연락 바랍니다.')

  const sent = await sendSms(env, fitToLms(text))

  // 문자가 유일한 전달 경로다 — 실패를 성공으로 응답하지 않는다.
  if (!sent.ok) {
    return json({ ok: false, error: 'delivery_failed', reason: sent.reason }, 502)
  }
  ctx.waitUntil(tally(env))
  return json({ ok: true, notified: true })
}

// 유입 경로(광고 파라미터·리퍼러)를 문자용 한 줄로 요약한다.
function summarizeAttr(raw: unknown): string {
  const clip = (s: unknown, n: number) => String(s ?? '').trim().slice(0, n)
  let attr: Record<string, string> | null = null
  try {
    attr = typeof raw === 'string' ? JSON.parse(raw) : (raw as typeof attr)
  } catch {
    return ''
  }
  if (!attr || typeof attr !== 'object') return ''
  const parts: string[] = []

  if (attr.n_query) parts.push(`검색어 "${clip(attr.n_query, 40)}"`)
  if (attr.n_keyword) parts.push(`광고키워드 "${clip(attr.n_keyword, 40)}"`)
  if (attr.utm_campaign) parts.push(`캠페인 ${clip(attr.utm_campaign, 30)}`)

  if (!parts.length) {
    const r = clip(attr.ref, 120)
    if (!r) parts.push('직접 방문 또는 즐겨찾기')
    else if (/naver/i.test(r)) parts.push('네이버 (검색·블로그 등)')
    else if (/google/i.test(r)) parts.push('구글 검색')
    else if (/daum|kakao/i.test(r)) parts.push('다음·카카오')
    else if (/chatgpt|perplexity|claude|gemini|copilot/i.test(r)) parts.push('AI 검색')
    else parts.push(r)
  }
  if (attr.landing) parts.push(`처음 본 화면 ${clip(attr.landing, 60)}`)
  return parts.join(' · ')
}
