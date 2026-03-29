export type SourceInputField = {
  name: string
  label: string
  type: 'text' | 'textarea'
  placeholder: string
  required?: boolean
  rows?: number
}

export type SourceWebConfig = {
  id: string
  name: string
  description: string
  fields: SourceInputField[]
}

export const SOURCE_WEB_CONFIGS: SourceWebConfig[] = [
  {
    id: 'anime1',
    name: 'Anime1',
    description: '固定为 curl 单输入，自动解析 URL / Referer / Cookie',
    fields: [
      {
        name: 'curl',
        label: 'Anime1 Curl',
        type: 'textarea',
        rows: 8,
        required: true,
        placeholder:
          "粘贴 curl 命令（自动解析视频地址、referer、cookie）\n例如：curl 'https://towa.v.anime1.me/...mp4' -b 'e=...; p=...; h=...' -H 'referer: https://anime1.me/'",
      },
    ],
  },
  {
    id: 'moovie',
    name: 'Moovie',
    description: 'm3u8 源站，固定 curl 单输入，自动解析 URL / Referer / Origin',
    fields: [
      {
        name: 'curl',
        label: 'Moovie Curl',
        type: 'textarea',
        rows: 8,
        required: true,
        placeholder:
          "粘贴 moovie 的完整 curl\n例如：curl 'https://cdn.wlcdn99.com:777/.../index.m3u8' -H 'origin: https://moovie.c2v2.com' -H 'referer: https://moovie.c2v2.com/'",
      },
    ],
  },
]
