import { getSourceAdapter } from '../sources/registry'
import type { ProxyMethod } from '../sources/types'
import { Agent } from 'undici'
import { lookup } from 'node:dns/promises'

const CORS_ORIGIN = process.env.CORS_ORIGIN ?? '*'
const DEFAULT_REFERER = process.env.DEFAULT_REFERER ?? 'https://anime1.me/'
const DEFAULT_COOKIE = process.env.DEFAULT_COOKIE ?? ''
const UPSTREAM_TIMEOUT_MS = Number.parseInt(
  process.env.PROXY_UPSTREAM_TIMEOUT_MS ?? '60000',
  10,
)
const CONNECT_TIMEOUT_MS = Number.parseInt(
  process.env.PROXY_CONNECT_TIMEOUT_MS ?? '30000',
  10,
)
const ENABLE_PROXY_LOG =
  (process.env.PROXY_DEBUG_LOG ?? '1').toLowerCase() !== '0'
const ANIME1_FALLBACK_HOSTS = (process.env.PROXY_ANIME1_HOST_FALLBACKS ??
  'towa.v.anime1.me,chima.v.anime1.me')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean)
const PROXY_ALLOWLIST = (process.env.PROXY_ALLOWLIST ?? '')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean)

const PASSTHROUGH_HEADERS = [
  'content-type',
  'content-length',
  'content-range',
  'accept-ranges',
  'cache-control',
  'etag',
  'last-modified',
]

type MoovieContext = {
  id: string
  playlistUrl: string
  referer: string
  cookie: string
  origin: string
  updatedAt: number
}

const MOOVIE_CONTEXT_TTL_MS = 10 * 60_000
const moovieContextStore = new Map<string, MoovieContext>()

function pruneMoovieContexts(now: number) {
  for (const [id, value] of moovieContextStore.entries()) {
    if (now - value.updatedAt > MOOVIE_CONTEXT_TTL_MS) {
      moovieContextStore.delete(id)
    }
  }
}

function getMoovieContextById(id: string) {
  const context = moovieContextStore.get(id)
  if (!context) {
    return null
  }
  if (Date.now() - context.updatedAt > MOOVIE_CONTEXT_TTL_MS) {
    moovieContextStore.delete(id)
    return null
  }
  context.updatedAt = Date.now()
  return context
}

export function registerMoovieContext(args: {
  playlistUrl: string
  referer: string
  cookie: string
  origin: string
}) {
  const now = Date.now()
  const id = crypto.randomUUID().slice(0, 12)
  const context: MoovieContext = {
    id,
    playlistUrl: args.playlistUrl,
    referer: args.referer,
    cookie: args.cookie,
    origin: args.origin,
    updatedAt: now,
  }
  moovieContextStore.set(id, context)
  pruneMoovieContexts(now)
  return id
}

export function resolveMooviePayloadFromContext(args: {
  contextId: string
  resourcePath?: string
  explicitUrl?: string
  requestUrl?: string
}) {
  const context = getMoovieContextById(args.contextId)
  if (!context) {
    return {
      ok: false as const,
      status: 410,
      code: 'MOOVIE_CONTEXT_EXPIRED',
      error: 'Moovie 播放上下文已过期，请重新粘贴 curl 并加载。',
    }
  }

  let targetUrl = new URL(context.playlistUrl)
  const explicitUrl = (args.explicitUrl ?? '').trim()
  if (explicitUrl) {
    try {
      targetUrl = new URL(explicitUrl)
    } catch {
      return {
        ok: false as const,
        status: 400,
        code: 'INVALID_URL',
        error: 'Invalid URL.',
      }
    }
  }
  const resourcePath = (args.resourcePath ?? '').trim()
  if (resourcePath && resourcePath !== '__manifest.m3u8') {
    targetUrl = new URL(resourcePath, context.playlistUrl)
  }

  if (args.requestUrl) {
    const requestUrl = new URL(args.requestUrl)
    if (requestUrl.search && !targetUrl.search) {
      targetUrl.search = requestUrl.search
    }
  }

  return {
    ok: true as const,
    value: {
      url: targetUrl.toString(),
      referer: context.referer,
      origin: context.origin,
      cookie: context.cookie,
      ctx: context.id,
    },
  }
}

const upstreamDispatcher = new Agent({
  connect: {
    timeout:
      Number.isFinite(CONNECT_TIMEOUT_MS) && CONNECT_TIMEOUT_MS > 0
        ? CONNECT_TIMEOUT_MS
        : 30_000,
  },
  autoSelectFamily: true,
  autoSelectFamilyAttemptTimeout: 250,
})

function maskCookie(value: string) {
  if (!value) {
    return ''
  }
  if (value.length <= 12) {
    return '***'
  }
  return `${value.slice(0, 6)}...${value.slice(-4)}`
}

function logProxy(event: string, data: Record<string, unknown>) {
  if (!ENABLE_PROXY_LOG) {
    return
  }
  console.log(
    `[proxy] ${event} ${JSON.stringify({
      ts: new Date().toISOString(),
      ...data,
    })}`,
  )
}

function getFallbackTargets(sourceId: string, targetUrl: URL) {
  if (sourceId !== 'anime1') {
    return [targetUrl]
  }

  const isAnimeVideoHost = targetUrl.hostname.endsWith('.v.anime1.me')
  if (!isAnimeVideoHost) {
    return [targetUrl]
  }

  const nextHosts = ANIME1_FALLBACK_HOSTS.filter(
    (host) => host !== targetUrl.hostname,
  )
  const targets = [targetUrl]
  for (const host of nextHosts) {
    const fallback = new URL(targetUrl.toString())
    fallback.hostname = host
    targets.push(fallback)
  }
  return targets
}

function shouldRewriteM3u8(options: {
  sourceId: string
  method: ProxyMethod
  target: URL
  contentType: string
}) {
  if (options.method !== 'GET') {
    return false
  }
  if (options.sourceId !== 'moovie') {
    return false
  }
  const type = options.contentType.toLowerCase()
  return (
    options.target.pathname.toLowerCase().endsWith('.m3u8') ||
    type.includes('application/vnd.apple.mpegurl') ||
    type.includes('application/x-mpegurl')
  )
}

function rewriteM3u8Playlist(args: {
  sourceId: string
  playlistText: string
  playlistUrl: URL
  referer: string
  cookie: string
  origin: string
  contextId?: string
}) {
  const toProxyUrl = (resource: string) => {
    const resourceUrl = new URL(resource, args.playlistUrl)
    if (args.sourceId === 'moovie' && args.contextId) {
      const moovieParams = new URLSearchParams({
        ctx: args.contextId,
        url: resourceUrl.toString(),
        referer: args.referer,
      })
      if (args.origin) {
        moovieParams.set('origin', args.origin)
      }
      if (args.cookie) {
        moovieParams.set('cookie', args.cookie)
      }
      return `/api/proxy/moovie?${moovieParams.toString()}`
    }

    const params = new URLSearchParams({
      url: resourceUrl.toString(),
      referer: args.referer,
    })
    if (args.cookie) {
      params.set('cookie', args.cookie)
    }
    if (args.origin) {
      params.set('origin', args.origin)
    }
    return `/api/proxy/${args.sourceId}?${params.toString()}`
  }

  const lines = args.playlistText.split(/\r?\n/)
  return lines
    .map((line) => {
      const trimmed = line.trim()
      if (!trimmed) {
        return line
      }

      // Rewrite URI attributes inside tags, e.g.
      // #EXT-X-MAP:URI="0000.ts" / #EXT-X-KEY:URI="..."
      if (trimmed.startsWith('#')) {
        return line.replace(
          /URI=(?:"([^"]+)"|'([^']+)'|([^,\s]+))/g,
          (_, doubleQuoted: string, singleQuoted: string, bare: string) => {
            const uri = doubleQuoted || singleQuoted || bare
            return `URI="${toProxyUrl(uri)}"`
          },
        )
      }

      return toProxyUrl(trimmed)
    })
    .join('\n')
}

function isHostnameAllowed(hostname: string) {
  if (PROXY_ALLOWLIST.length === 0) {
    return true
  }

  return PROXY_ALLOWLIST.some((entry) => {
    const normalized = entry.toLowerCase()
    const normalizedHost = hostname.toLowerCase()

    if (normalized.startsWith('*.')) {
      const suffix = normalized.slice(2)
      return normalizedHost === suffix || normalizedHost.endsWith(`.${suffix}`)
    }

    return normalizedHost === normalized || normalizedHost.endsWith(`.${normalized}`)
  })
}

export function withProxyCorsHeaders(headers: Headers) {
  headers.set('Access-Control-Allow-Origin', CORS_ORIGIN)
  headers.set('Access-Control-Allow-Headers', 'Range, Content-Type, X-Proxy-Error')
  headers.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS')
  headers.set(
    'Access-Control-Expose-Headers',
    'Content-Length, Content-Range, Accept-Ranges, Content-Type, X-Proxy-Error',
  )
}

function jsonResponse(
  status: number,
  body: Record<string, string | number | boolean>,
) {
  const headers = new Headers({ 'Content-Type': 'application/json' })
  const errorMessage = typeof body.error === 'string' ? body.error : ''
  if (errorMessage) {
    headers.set('X-Proxy-Error', encodeURIComponent(errorMessage))
  }
  withProxyCorsHeaders(headers)
  return new Response(JSON.stringify(body), { status, headers })
}

export function createProxyOptionsResponse() {
  const headers = new Headers()
  withProxyCorsHeaders(headers)
  return new Response(null, { status: 204, headers })
}

async function fetchWithRetry(
  input: URL,
  init: RequestInit & { dispatcher?: Agent },
  maxAttempts: number,
  meta: { requestId: string; sourceId: string; method: ProxyMethod },
) {
  let lastError: unknown
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      logProxy('upstream-attempt', {
        requestId: meta.requestId,
        sourceId: meta.sourceId,
        method: meta.method,
        attempt,
        target: input.toString(),
      })
      return await fetch(input, init)
    } catch (error) {
      lastError = error
      logProxy('upstream-attempt-failed', {
        requestId: meta.requestId,
        sourceId: meta.sourceId,
        method: meta.method,
        attempt,
        error: error instanceof Error ? error.message : String(error),
      })
      if (attempt === maxAttempts) {
        throw error
      }
    }
  }
  throw lastError
}

export async function proxyBySource(options: {
  sourceId: string
  payload: unknown
  request: Request
  method: ProxyMethod
}) {
  const requestId = crypto.randomUUID().slice(0, 8)
  const startedAt = Date.now()

  const adapter = getSourceAdapter(options.sourceId)
  if (!adapter) {
    const requestUrl = new URL(options.request.url)
    const refererHeader = options.request.headers.get('referer') ?? ''
    const secFetchDest = options.request.headers.get('sec-fetch-dest') ?? ''
    const likelySegmentRequest = /\.(ts|m4s|m4a|aac|mp4|m3u8)$/i.test(options.sourceId)

    const diagnoseMessage = likelySegmentRequest
      ? `Unknown source "${options.sourceId}". This request looks like an HLS segment URL being resolved as /api/proxy/${options.sourceId}. The playlist likely contains relative segment URIs that were not rewritten to /api/proxy/moovie?...`
      : `Unknown source: ${options.sourceId}`

    logProxy('source-not-found', {
      requestId,
      sourceId: options.sourceId,
      method: options.method,
      requestUrl: requestUrl.toString(),
      referer: refererHeader,
      secFetchDest,
      hint: likelySegmentRequest
        ? 'Likely moovie playlist relative URI issue.'
        : '',
    })
    return jsonResponse(404, {
      code: 'SOURCE_NOT_FOUND',
      error: diagnoseMessage,
    })
  }

  const parsed = adapter.parsePayload(options.payload, {
    referer: DEFAULT_REFERER,
    cookie: DEFAULT_COOKIE,
  })
  if (!parsed.ok) {
    logProxy('payload-invalid', {
      requestId,
      sourceId: options.sourceId,
      method: options.method,
      status: parsed.status,
      error: parsed.error,
      code: parsed.code ?? 'BAD_REQUEST',
    })
    return jsonResponse(parsed.status, {
      code: parsed.code ?? 'BAD_REQUEST',
      error: parsed.error,
    })
  }

  const { targetUrl, referer, cookie, origin } = parsed.value
  const payloadContextId =
    options.payload &&
    typeof options.payload === 'object' &&
    'ctx' in options.payload &&
    typeof (options.payload as { ctx?: unknown }).ctx === 'string'
      ? (options.payload as { ctx: string }).ctx.trim()
      : ''
  let moovieContextId = ''

  if (options.sourceId === 'moovie') {
    if (payloadContextId && getMoovieContextById(payloadContextId)) {
      moovieContextId = payloadContextId
    } else if (targetUrl.pathname.toLowerCase().endsWith('.m3u8')) {
      moovieContextId = registerMoovieContext({
        playlistUrl: targetUrl.toString(),
        referer,
        cookie,
        origin: origin ?? '',
      })
    }
  }

  if (!isHostnameAllowed(targetUrl.hostname)) {
    logProxy('host-not-allowed', {
      requestId,
      sourceId: options.sourceId,
      method: options.method,
      hostname: targetUrl.hostname,
    })
    return jsonResponse(403, {
      code: 'HOST_NOT_ALLOWED',
      error: `Hostname ${targetUrl.hostname} is not allowed by PROXY_ALLOWLIST.`,
    })
  }

  const upstreamHeaders = new Headers()
  const rangeHeader = options.request.headers.get('range')
  if (rangeHeader) {
    upstreamHeaders.set('range', rangeHeader)
  }

  upstreamHeaders.set('accept', options.request.headers.get('accept') ?? '*/*')

  const acceptLanguage = options.request.headers.get('accept-language')
  if (acceptLanguage) {
    upstreamHeaders.set('accept-language', acceptLanguage)
  }

  const clientAcceptEncoding = options.request.headers.get('accept-encoding')
  if (clientAcceptEncoding) {
    upstreamHeaders.set('accept-encoding', clientAcceptEncoding)
  }

  upstreamHeaders.set(
    'user-agent',
    options.request.headers.get('user-agent') ??
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36',
  )

  upstreamHeaders.set('referer', referer)

  if (origin) {
    upstreamHeaders.set('origin', origin)
  } else {
    try {
      upstreamHeaders.set('origin', new URL(referer).origin)
    } catch {
      upstreamHeaders.set('origin', targetUrl.origin)
    }
  }

  if (cookie) {
    upstreamHeaders.set('cookie', cookie)
  }

  logProxy('request-start', {
    requestId,
    sourceId: options.sourceId,
    method: options.method,
    target: targetUrl.toString(),
    referer,
    origin: upstreamHeaders.get('origin'),
    hasCookie: Boolean(cookie),
    cookiePreview: maskCookie(cookie),
    range: upstreamHeaders.get('range') ?? '',
  })

  const abortController = new AbortController()
  const timeoutId = setTimeout(
    () => abortController.abort(),
    Number.isFinite(UPSTREAM_TIMEOUT_MS) && UPSTREAM_TIMEOUT_MS > 0
      ? UPSTREAM_TIMEOUT_MS
      : 60_000,
  )

  try {
    try {
      const resolved = await lookup(targetUrl.hostname, { all: true })
      logProxy('dns-resolved', {
        requestId,
        sourceId: options.sourceId,
        hostname: targetUrl.hostname,
        addresses: resolved.map((item) => item.address),
      })
    } catch (dnsError) {
      const dnsMessage =
        dnsError instanceof Error ? dnsError.message : String(dnsError)
      logProxy('dns-resolve-failed', {
        requestId,
        sourceId: options.sourceId,
        hostname: targetUrl.hostname,
        error: dnsMessage,
      })
      logProxy('dns-resolve-fallback-ready', {
        requestId,
        sourceId: options.sourceId,
        hostname: targetUrl.hostname,
      })
    }

    const candidates = getFallbackTargets(options.sourceId, targetUrl)
    let upstream: Response | null = null
    let upstreamTarget = targetUrl.toString()
    let lastError: unknown

    for (let index = 0; index < candidates.length; index += 1) {
      const candidate = candidates[index]
      const isFallback = index > 0
      if (isFallback) {
        logProxy('fallback-target', {
          requestId,
          sourceId: options.sourceId,
          from: targetUrl.toString(),
          to: candidate.toString(),
        })
      }

      try {
        upstream = await fetchWithRetry(
          candidate,
          {
            method: options.method,
            headers: upstreamHeaders,
            redirect: 'follow',
            signal: abortController.signal,
            dispatcher: upstreamDispatcher,
          },
          2,
          { requestId, sourceId: options.sourceId, method: options.method },
        )
        upstreamTarget = candidate.toString()
        break
      } catch (error) {
        lastError = error
      }
    }

    if (!upstream) {
      throw lastError
    }

    clearTimeout(timeoutId)

    const responseHeaders = new Headers()
    withProxyCorsHeaders(responseHeaders)

    const upstreamTargetUrl = new URL(upstreamTarget)
    const upstreamContentType = upstream.headers.get('content-type') ?? ''
    const needsM3u8Rewrite = shouldRewriteM3u8({
      sourceId: options.sourceId,
      method: options.method,
      target: upstreamTargetUrl,
      contentType: upstreamContentType,
    })

    for (const header of PASSTHROUGH_HEADERS) {
      if (needsM3u8Rewrite && header === 'content-length') {
        continue
      }
      const value = upstream.headers.get(header)
      if (value) {
        responseHeaders.set(header, value)
      }
    }

    if (upstream.status >= 400) {
      const mappedError = adapter.mapUpstreamError?.(upstream.status, targetUrl)
      responseHeaders.set(
        'X-Proxy-Error',
        encodeURIComponent(
          mappedError ?? `上游请求失败，状态码 ${upstream.status}。`,
        ),
      )
    }

    logProxy('request-end', {
      requestId,
      sourceId: options.sourceId,
      method: options.method,
      target: upstreamTarget,
      status: upstream.status,
      durationMs: Date.now() - startedAt,
      contentType: upstream.headers.get('content-type') ?? '',
      contentLength: upstream.headers.get('content-length') ?? '',
    })

    let responseBody: BodyInit | null = options.method === 'HEAD' ? null : upstream.body
    if (needsM3u8Rewrite) {
      const playlistText = await upstream.text()
      const rewritten = rewriteM3u8Playlist({
        sourceId: options.sourceId,
        playlistText,
        playlistUrl: upstreamTargetUrl,
        referer,
        cookie,
        origin: upstreamHeaders.get('origin') ?? '',
        contextId: moovieContextId || undefined,
      })
      responseBody = rewritten
      responseHeaders.set('content-type', 'application/vnd.apple.mpegurl')
      logProxy('m3u8-rewritten', {
        requestId,
        sourceId: options.sourceId,
        target: upstreamTarget,
        length: rewritten.length,
        preview: rewritten.split('\n').slice(0, 6),
      })
      const unresolvedTsMatch = rewritten.match(/(^|\n)\s*[^#\n][^\n]*\.ts(\?|$)/i)
      if (unresolvedTsMatch) {
        logProxy('m3u8-unresolved-uri', {
          requestId,
          sourceId: options.sourceId,
          sample: unresolvedTsMatch[0].trim(),
        })
      }
    }

    return new Response(responseBody, {
      status: upstream.status,
      headers: responseHeaders,
    })
  } catch (error) {
    clearTimeout(timeoutId)
    let message = error instanceof Error ? error.message : 'Unknown proxy error.'
    if (
      error &&
      typeof error === 'object' &&
      'cause' in error &&
      (error as { cause?: unknown }).cause &&
      typeof (error as { cause?: unknown }).cause === 'object'
    ) {
      const cause = (error as { cause?: { message?: string } }).cause
      if (typeof cause?.message === 'string' && cause.message) {
        message = `${message} (${cause.message})`
      }
    }
    const causeCode =
      error &&
      typeof error === 'object' &&
      'cause' in error &&
      (error as { cause?: { code?: string } }).cause?.code
        ? String((error as { cause?: { code?: string } }).cause?.code)
        : ''
    if (causeCode === 'ENOTFOUND' || causeCode === 'EAI_AGAIN') {
      message = `DNS 解析失败：无法解析 ${targetUrl.hostname}。`
    }
    logProxy('request-error', {
      requestId,
      sourceId: options.sourceId,
      method: options.method,
      durationMs: Date.now() - startedAt,
      error: message,
    })
    return jsonResponse(502, { code: 'UPSTREAM_FETCH_ERROR', error: message })
  }
}
