import type { ProxyPayload, SourceAdapter } from '../types'

const DEFAULT_REFERER = 'https://anime1.me/'

function parseCurlPayload(raw: string): ProxyPayload | null {
  const normalized = raw.replace(/\\\r?\n/g, ' ').replace(/\s+/g, ' ').trim()
  const urlMatch =
    normalized.match(/curl\s+(?:--\S+\s+)*['"]([^'"]+)['"]/i) ||
    normalized.match(/(https?:\/\/[^\s'"]+)/i)
  const refererMatch = normalized.match(/-H\s+['"]referer:\s*([^'"]+)['"]/i)
  const cookieByFlagMatch = normalized.match(/(?:-b|--cookie)\s+['"]([^'"]+)['"]/i)
  const cookieByHeaderMatch = normalized.match(/-H\s+['"]cookie:\s*([^'"]+)['"]/i)

  const url = urlMatch?.[1]?.trim()
  if (!url) {
    return null
  }

  return {
    url,
    referer: refererMatch?.[1]?.trim() || DEFAULT_REFERER,
    cookie: cookieByFlagMatch?.[1]?.trim() || cookieByHeaderMatch?.[1]?.trim() || '',
  }
}

export const anime1Adapter: SourceAdapter = {
  id: 'anime1',
  name: 'Anime1',
  inputMode: 'curl-single',
  parsePayload: (payload, defaults) => {
    let parsed: ProxyPayload | null = null

    if (typeof payload === 'string') {
      parsed = parseCurlPayload(payload)
    } else if (
      payload &&
      typeof payload === 'object' &&
      'curl' in payload &&
      typeof payload.curl === 'string'
    ) {
      parsed = parseCurlPayload(payload.curl)
    } else if (payload && typeof payload === 'object') {
      const data = payload as Partial<ProxyPayload>
      parsed = {
        url: String(data.url ?? '').trim(),
        referer: String(data.referer ?? '').trim(),
        cookie: String(data.cookie ?? '').trim(),
      }
    }

    if (!parsed?.url) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_PAYLOAD',
        error: 'Missing url query parameter.',
      }
    }

    let targetUrl: URL
    try {
      targetUrl = new URL(parsed.url)
    } catch {
      return { ok: false, status: 400, code: 'INVALID_URL', error: 'Invalid URL.' }
    }

    if (!['http:', 'https:'].includes(targetUrl.protocol)) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_PROTOCOL',
        error: 'Only http/https protocols are allowed.',
      }
    }

    return {
      ok: true,
      value: {
        targetUrl,
        referer: parsed.referer || defaults.referer || DEFAULT_REFERER,
        cookie: parsed.cookie || defaults.cookie,
        origin: undefined,
      },
    }
  },
  mapUpstreamError: (status, targetUrl) => {
    const isAnime1Host =
      targetUrl.hostname === 'anime1.me' ||
      targetUrl.hostname.endsWith('.anime1.me')
    if (status === 403 && isAnime1Host) {
      return '上游返回 403：cookie 与该视频地址不匹配，请重新输入对应 cookie。'
    }
    return undefined
  },
}
