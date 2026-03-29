import type { ProxyPayload, SourceAdapter } from '../types'

const DEFAULT_REFERER = 'https://moovie.c2v2.com/'
const DEFAULT_ORIGIN = 'https://moovie.c2v2.com'

function parseCurlPayload(raw: string): (ProxyPayload & { origin?: string }) | null {
  const normalized = raw.replace(/\\\r?\n/g, ' ').replace(/\s+/g, ' ').trim()
  const urlMatch =
    normalized.match(/curl\s+(?:--\S+\s+)*['"]([^'"]+)['"]/i) ||
    normalized.match(/(https?:\/\/[^\s'"]+)/i)
  const refererMatch = normalized.match(/-H\s+['"]referer:\s*([^'"]+)['"]/i)
  const originMatch = normalized.match(/-H\s+['"]origin:\s*([^'"]+)['"]/i)
  const cookieByFlagMatch = normalized.match(/(?:-b|--cookie)\s+['"]([^'"]+)['"]/i)
  const cookieByHeaderMatch = normalized.match(/-H\s+['"]cookie:\s*([^'"]+)['"]/i)

  const url = urlMatch?.[1]?.trim()
  if (!url) {
    return null
  }

  return {
    url,
    referer: refererMatch?.[1]?.trim() || DEFAULT_REFERER,
    origin: originMatch?.[1]?.trim() || DEFAULT_ORIGIN,
    cookie: cookieByFlagMatch?.[1]?.trim() || cookieByHeaderMatch?.[1]?.trim() || '',
  }
}

export const moovieAdapter: SourceAdapter = {
  id: 'moovie',
  name: 'Moovie',
  inputMode: 'curl-single',
  parsePayload: (payload, defaults) => {
    let parsed: (ProxyPayload & { origin?: string }) | null = null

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
      const data = payload as Partial<ProxyPayload> & { origin?: string }
      parsed = {
        url: String(data.url ?? '').trim(),
        referer: String(data.referer ?? '').trim(),
        origin: String(data.origin ?? '').trim(),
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
        origin: parsed.origin || DEFAULT_ORIGIN,
        cookie: parsed.cookie || defaults.cookie,
      },
    }
  },
  mapUpstreamError: (status) => {
    if (status === 403) {
      return '上游返回 403：请检查 referer/origin 是否匹配 moovie 源站策略。'
    }
    return undefined
  },
}
