// 접수 후 이어진 이룸쌤 대화 보고 API — 연락처를 남긴 방문자가 그 뒤로 대화를 더 이어갔을 때,
// 대화창을 닫거나 페이지를 떠나는 시점에 "그 이후 대화"를 원장님께 문자로 한 번 더 보낸다.
// 접수 문자만 보고 전화를 걸면 접수 이후에 나온 중요한 이야기(학교·시간대 등)를 놓치기 때문이다.
//
// 클라이언트가 "마지막으로 보고한 메시지 수"를 기억해 새 내용이 있을 때만 부르고, 보고는 항상
// 누적 전문이다 — 마지막에 온 문자 한 통이 완본이 된다.
import { sendSms, fitToLms } from './_sms'
import type { SmsEnv } from './_sms'

interface Env extends SmsEnv {
  AI?: { run(model: string, options: Record<string, unknown>): Promise<unknown> }
  ANTHROPIC_API_KEY?: string
}

// 문자 발송을 유발하는 경로이므로 접수보다 조금만 넉넉하게 제한한다
const WINDOW_MS = 10 * 60 * 1000
const MAX_PER_WINDOW = 4
const hits = new Map<string, number[]>()

function rateLimited(ip: string): boolean {
  const now = Date.now()
  const arr = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS)
  arr.push(now)
  hits.set(ip, arr)
  return arr.length > MAX_PER_WINDOW
}

export const onRequestPost: PagesFunction<Env> = async (ctx) => {
  const { request, env } = ctx
  const ref = request.headers.get('origin') || request.headers.get('referer') || ''
  if (ref && !/iroommath\.com|localhost|127\.0\.0\.1|pages\.dev/.test(ref)) {
    return new Response(null, { status: 403 })
  }
  const ip = request.headers.get('cf-connecting-ip') || 'unknown'
  if (rateLimited(ip)) return new Response(null, { status: 429 })

  let body: { name?: string; phone?: string; chat?: string }
  try {
    body = await request.json()
  } catch {
    return new Response(null, { status: 400 })
  }
  const name = String(body.name || '')
    .replace(/[\r\n]/g, ' ')
    .trim()
    .slice(0, 20)
  const phone = String(body.phone || '').replace(/[^0-9]/g, '')
  const chat = String(body.chat || '')
    .replace(/\r/g, '')
    .trim()
    .slice(0, 6000)
  if (name.length < 2 || !/^01[0-9]{8,9}$/.test(phone) || chat.length < 10) {
    return new Response(null, { status: 400 })
  }

  // sendBeacon 경로라 응답 본문은 아무도 읽지 않는다 — 발송은 waitUntil에 맡기고 즉시 204
  ctx.waitUntil(
    sendSms(
      env,
      fitToLms(
        `[이룸수학] ${name}(${phone}) 상담 대화가 이어졌습니다\n` +
          `※ 앞서 보낸 접수 문자와 같은 분입니다. 아래가 지금까지의 전체 대화입니다.\n\n` +
          chat,
      ),
    ).then(() => undefined),
  )
  return new Response(null, { status: 204 })
}
