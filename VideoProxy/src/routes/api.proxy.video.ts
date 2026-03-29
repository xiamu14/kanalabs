import { createFileRoute } from '@tanstack/react-router'
import {
  createProxyOptionsResponse,
  proxyBySource,
} from '../server/proxy-engine'

export const Route = createFileRoute('/api/proxy/video')({
  server: {
    handlers: {
      OPTIONS: async () => createProxyOptionsResponse(),
      GET: async ({ request }) => {
        const url = new URL(request.url)
        return proxyBySource({
          sourceId: 'anime1',
          method: 'GET',
          request,
          payload: {
            url: url.searchParams.get('url') ?? '',
            referer: url.searchParams.get('referer') ?? '',
            cookie: url.searchParams.get('cookie') ?? '',
          },
        })
      },
      HEAD: async ({ request }) => {
        const url = new URL(request.url)
        return proxyBySource({
          sourceId: 'anime1',
          method: 'HEAD',
          request,
          payload: {
            url: url.searchParams.get('url') ?? '',
            referer: url.searchParams.get('referer') ?? '',
            cookie: url.searchParams.get('cookie') ?? '',
          },
        })
      },
    },
  },
})
