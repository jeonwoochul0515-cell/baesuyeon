// 솔라피(Solapi) 문자 발송 공통 헬퍼 — Cloudflare Pages Functions의 WebCrypto로 HMAC-SHA256 서명.
// 길이에 따라 SMS/LMS를 자동으로 골라 보낸다(LMS 2,000바이트까지 — 대화 요약·전문이 들어가므로).
export interface SmsEnv {
  SOLAPI_API_KEY?: string
  SOLAPI_API_SECRET?: string
  SOLAPI_SENDER?: string // 사전 등록된 발신번호 (01026085099)
  ALERT_TO_PHONE?: string // 원장님 수신번호 (01048126947)
}

async function hmacSha256Hex(secret: string, msg: string): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg))
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function randomSalt(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
}

const clean = (v?: string) => (v || '').replace(/[^0-9]/g, '')

// 문자 과금 기준 바이트 수(EUC-KR) — 한글·전각은 2바이트, 그 외 1바이트
export function smsBytes(text: string): number {
  let n = 0
  for (const ch of text) n += ch.charCodeAt(0) > 0x7f ? 2 : 1
  return n
}

// LMS 상한(2,000바이트)에 맞춰 뒤를 잘라 낸다. 잘렸으면 그 사실을 본문에 남긴다.
export function fitToLms(text: string, limit = 1960): string {
  if (smsBytes(text) <= limit) return text
  const mark = '\n…(문자 길이 제한으로 이후 생략)'
  const budget = limit - smsBytes(mark)
  let out = ''
  let n = 0
  for (const ch of text) {
    const w = ch.charCodeAt(0) > 0x7f ? 2 : 1
    if (n + w > budget) break
    out += ch
    n += w
  }
  return out + mark
}

// 발송 성공 여부만 반환한다. 실패해도 예외를 던지지 않는다(접수 흐름을 막지 않기 위해).
export async function sendSms(
  env: SmsEnv,
  text: string,
  to?: string,
): Promise<{ ok: boolean; reason?: string }> {
  // 시크릿 등록 시 섞여 들어간 줄바꿈·공백 방어
  const apiKey = (env.SOLAPI_API_KEY || '').trim()
  const apiSecret = (env.SOLAPI_API_SECRET || '').trim()
  const from = (env.SOLAPI_SENDER || '').trim()
  const recipient = (to || env.ALERT_TO_PHONE || '').trim()
  if (!apiKey || !apiSecret || !from || !recipient) {
    return { ok: false, reason: 'solapi_not_configured' }
  }
  try {
    const body = fitToLms(text)
    const long = smsBytes(body) > 90
    const date = new Date().toISOString()
    const salt = randomSalt()
    const signature = await hmacSha256Hex(apiSecret, date + salt)
    // 수신번호는 콤마로 여러 명 지정 가능 — 관리자 폰 1대 유실에 대비
    const recipients = String(recipient).split(',').map(clean).filter(Boolean)
    const resp = await fetch('https://api.solapi.com/messages/v4/send-many/detail', {
      method: 'POST',
      headers: {
        Authorization: `HMAC-SHA256 apiKey=${apiKey}, date=${date}, salt=${salt}, signature=${signature}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        messages: recipients.map((rcpt) => ({
          to: rcpt,
          from: clean(from),
          text: body,
          type: long ? 'LMS' : 'SMS',
          ...(long ? { subject: '이룸수학 상담접수' } : {}),
        })),
      }),
    })
    if (!resp.ok) return { ok: false, reason: `solapi_${resp.status}` }
    return { ok: true }
  } catch (e) {
    return { ok: false, reason: String(e) }
  }
}
