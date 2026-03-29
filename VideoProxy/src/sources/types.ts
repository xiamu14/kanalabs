export type ProxyMethod = 'GET' | 'HEAD'

export type ProxyPayload = {
  url: string
  referer?: string
  cookie?: string
}

export type ParseSuccess = {
  ok: true
  value: {
    targetUrl: URL
    referer: string
    cookie: string
    origin?: string
  }
}

export type ParseFailure = {
  ok: false
  status: number
  error: string
  code?: string
}

export type ParseResult = ParseSuccess | ParseFailure

export type SourceAdapter = {
  id: string
  name: string
  inputMode: 'curl-single'
  parsePayload: (payload: unknown, defaults: {
    referer: string
    cookie: string
  }) => ParseResult
  mapUpstreamError?: (status: number, targetUrl: URL) => string | undefined
}
