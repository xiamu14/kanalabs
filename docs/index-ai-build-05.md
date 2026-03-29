# Super Assistant Build 05: Video Domain Services

## Scope

本文件定义第一阶段视频服务 MVP 的 domain service 设计。

目标是把当前项目已经具备的代理播放能力，接入新的：

- thread
- outcome
- action
- continue watching
- watch subscription

体系中。

本文件重点回答：

- 视频服务在后端应拆成哪些 service
- 各 service 的输入输出边界是什么
- 当前已有 `proxy-engine` 和 `sources` 如何复用
- 哪些能力属于同步链路
- 哪些能力要延后到异步任务

本文件不展开：

- 数据库 schema 细节
- API route 细节
- 前端 renderer 实现

## Current Codebase Reuse

当前仓库已经有一份可复用的视频播放代码副本，位于 `VideoProxy/` 子目录：

- [api.proxy.$sourceId.ts](/Users/ben/Documents/workspace/project/kanalabs/VideoProxy/src/routes/api.proxy.$sourceId.ts)
- [api.proxy.video.ts](/Users/ben/Documents/workspace/project/kanalabs/VideoProxy/src/routes/api.proxy.video.ts)
- [proxy-engine.ts](/Users/ben/Documents/workspace/project/kanalabs/VideoProxy/src/server/proxy-engine.ts)
- [registry.ts](/Users/ben/Documents/workspace/project/kanalabs/VideoProxy/src/sources/registry.ts)
- [types.ts](/Users/ben/Documents/workspace/project/kanalabs/VideoProxy/src/sources/types.ts)
- [anime1/index.ts](/Users/ben/Documents/workspace/project/kanalabs/VideoProxy/src/sources/anime1/index.ts)
- [moovie/index.ts](/Users/ben/Documents/workspace/project/kanalabs/VideoProxy/src/sources/moovie/index.ts)

这套代码已经完成了：

- 多 source adapter
- curl / payload 解析
- referer / cookie / origin 提取
- 代理转发
- m3u8 重写
- 统一 proxy URL 输出

第一阶段新系统不应重写这条链路，而应把它内化为 `video.resolve-playback` capability 和 `Video Playback Domain Service` 的底层执行器。

## Video Domain Goal

第一阶段视频 domain 的目标不是做完整视频平台，而是服务于以下闭环：

- 理解用户视频意图
- 生成视频候选
- 解析出可播放结果
- 从聊天页进入播放
- 记录继续观看
- 建立更新提醒

因此，视频 domain service 应围绕这条闭环拆分，而不是围绕传统“播放器模块”“列表页模块”拆分。

## Required Video Services

第一阶段建议固定以下 service：

- `VideoIntentService`
- `VideoSearchService`
- `VideoPlaybackResolveService`
- `VideoPlaybackSessionService`
- `VideoContinueService`
- `VideoWatchService`
- `VideoThreadService`

## Service 1: VideoIntentService

### Responsibility

负责把 AI 编排层已经识别出的用户意图收敛成视频 domain 内部命令。

它不负责调用模型，也不负责直接搜索数据。

### Input

- 当前线程上下文
- 用户文本
- AI orchestration output

### Output

输出统一的视频命令之一：

- `recommend`
- `search`
- `play`
- `continue`
- `watch`

### Why It Exists

即使 AI 层已经做了初步判断，业务层仍然需要一个收口层，避免：

- AI 直接控制 domain 行为
- capability 直接决定线程结构

## Service 2: VideoSearchService

### Responsibility

负责生成视频候选列表。

第一阶段允许它内部有两种来源：

- 基于已有 source 的规则搜索
- 临时 mock / curated source 结果

### MVP Reality

因为当前项目还没有完整的站点搜索能力，第一阶段应允许 `VideoSearchService` 采取渐进策略：

- 对明确 source 的输入，直接走 source adapter 相关逻辑
- 对模糊推荐，先返回有限候选或人工可控候选
- 不要求第一阶段实现完整全网视频搜索

### Input

```ts
type VideoSearchInput = {
  userId: string
  threadId: string | null
  query: string
  mode: 'recommend' | 'search'
}
```

### Output

```ts
type VideoCandidate = {
  videoKey: string
  title: string
  sourceId: string
  summary?: string
  posterUrl?: string | null
  metadata?: Record<string, unknown>
}
```

### Output Rules

- 只返回标准化候选
- 不直接返回 provider 原始 HTML / JSON
- 候选应尽量能够进一步进入 playback resolve

## Service 3: VideoPlaybackResolveService

### Responsibility

负责把一个已选定的视频候选或已提供的视频 source 信息，解析成最终可播放结果。

这就是第一阶段视频 domain 中最关键的 service。

### Reuse Rule

它必须复用当前项目已有的：

- source adapter
- proxy engine
- proxy route contract

不能另起一套播放器解析链。

### Inputs

允许两种输入路径：

#### Path A: Structured Source Payload

来自 source-specific payload，例如：

- curl
- url + referer + cookie
- moovie context

#### Path B: Selected Candidate

来自上一步搜索或推荐选中的候选项。

### Output

```ts
type ResolvedPlayback = {
  videoKey: string
  title: string
  sourceId: string
  playbackUrl: string
  posterUrl?: string | null
  metadata?: Record<string, unknown>
}
```

### Existing Code Mapping

应优先封装并复用：

- `getSourceAdapter()`
- `adapter.parsePayload()`
- `/api/proxy/:sourceId` POST 解析逻辑
- `proxyBySource()`

理想做法是把当前 route 里的一部分逻辑下沉到 domain service，可被：

- 旧 UI
- 新聊天页

共同复用。

## Service 4: VideoPlaybackSessionService

### Responsibility

负责“播放动作”的系统侧收口。

注意：

它不负责浏览器真实媒体播放控制，而负责系统业务层面的播放会话记录。

### Responsibilities

- 接收 `video.play` action
- 生成 `video.playback` outcome
- 创建或更新继续观看上下文
- 记录当前线程的主播放结果

### Input

```ts
type StartPlaybackInput = {
  userId: string
  threadId: string
  resolvedPlayback: ResolvedPlayback
}
```

### Output

输出新的 `video.playback` outcome 和必要 thread state update。

## Service 5: VideoContinueService

### Responsibility

负责继续观看关系。

这是第一阶段“持续服务”最重要的 service 之一。

### Responsibilities

- 记录最近播放
- 更新播放位置
- 查询用户最近可继续的视频事项
- 生成 `video.continue` outcome

### Required Methods

- `saveContinueSession`
- `loadLatestContinue`
- `dismissContinue`

### Important Rule

`continue watching` 必须被视为用户资产，而不是前端临时状态。

因此它必须落数据库，而不是仅依赖 localStorage。

## Service 6: VideoWatchService

### Responsibility

负责视频更新提醒或追更关系。

### Responsibilities

- 创建 watch subscription
- 暂停或关闭 watch
- 轮询检查更新
- 命中更新后生成线程唤醒事件

### Sync vs Async

同步链路只负责：

- 创建 watch
- 展示 watch 状态

异步链路负责：

- 定期检查更新
- 命中后生成新的 outcome 或线程事件

### Important Rule

第一阶段 watch 只做“轻提醒”，不做复杂追番系统。

## Service 7: VideoThreadService

### Responsibility

负责视频事项与通用线程系统的桥接。

### Responsibilities

- 创建视频线程标题
- 生成视频线程摘要
- 将视频 outcome 与 thread 绑定
- 决定哪些视频结果应 dock

### Why It Exists

如果没有这个 service，视频 domain 很容易直接侵入通用线程内核。

它的作用是：

- 让视频 domain 保有自己语义
- 但不破坏通用 thread contract

## Suggested Directory Layout

建议新增：

```text
src/server/domain/video/
  intent-service.ts
  search-service.ts
  playback-resolve-service.ts
  playback-session-service.ts
  continue-service.ts
  watch-service.ts
  thread-service.ts
```

## Capability Mapping

这些 video domain service 和 capability 的关系建议如下：

- `video.search`
  调用 `VideoSearchService`
- `video.resolve-playback`
  调用 `VideoPlaybackResolveService`
- `video.create-watch`
  调用 `VideoWatchService`
- `video.load-continue`
  调用 `VideoContinueService`

说明：

- capability 是 AI orchestration 可见层
- domain service 是业务内核
- capability 不应直接包含复杂业务规则

## Existing Proxy Integration Plan

当前已有 proxy route 不应在第一阶段删除。

建议处理方式：

### Keep

- 保留 [api.proxy.$sourceId.ts](/Users/ben/Documents/workspace/project/kanalabs/VideoProxy/src/routes/api.proxy.$sourceId.ts)
- 保留 [api.proxy.video.ts](/Users/ben/Documents/workspace/project/kanalabs/VideoProxy/src/routes/api.proxy.video.ts)
- 保留 [proxy-engine.ts](/Users/ben/Documents/workspace/project/kanalabs/VideoProxy/src/server/proxy-engine.ts)
- 保留 source adapter 体系

### Refactor Direction

逐步将当前 route 内的“解析并生成 proxyUrl”的业务逻辑抽到 `VideoPlaybackResolveService`。

目标是：

- 旧表单 UI 仍可工作
- 新聊天页通过同一 service 获得 playback result

这能保证迁移期最平滑。

## Suggested Playback Resolve Skeleton

```ts
// src/server/domain/video/playback-resolve-service.ts
import { getSourceAdapter } from '../../sources/registry'
import { env } from '../../env'

export async function resolvePlaybackFromSourcePayload(input: {
  sourceId: string
  payload: unknown
}): Promise<{
  title: string
  sourceId: string
  playbackUrl: string
}> {
  const adapter = getSourceAdapter(input.sourceId)
  if (!adapter) {
    throw new Error(`Unknown source: ${input.sourceId}`)
  }

  const parsed = adapter.parsePayload(input.payload, {
    referer: env.DEFAULT_REFERER ?? 'https://anime1.me/',
    cookie: env.DEFAULT_COOKIE ?? '',
  })

  if (!parsed.ok) {
    throw new Error(parsed.error)
  }

  const params = new URLSearchParams({
    url: parsed.value.targetUrl.toString(),
    referer: parsed.value.referer,
  })

  if (parsed.value.cookie) {
    params.set('cookie', parsed.value.cookie)
  }

  if (parsed.value.origin) {
    params.set('origin', parsed.value.origin)
  }

  return {
    title: parsed.value.targetUrl.pathname.split('/').pop() ?? 'Untitled Video',
    sourceId: input.sourceId,
    playbackUrl: `/api/proxy/${input.sourceId}?${params.toString()}`,
  }
}
```

说明：

- 这段代码展示的是 service 化方向
- 真正落地时应把 moovie context 特殊逻辑一起吸收进去

## Outcome Generation Rules

视频 domain service 不直接返回 UI 组件。

它们应返回：

- 标准业务结果
- 或标准化 payload

由 thread / outcome builder 再包装成：

- `video.recommendation`
- `video.options`
- `video.playback`
- `video.continue`
- `video.watch`

这条规则必须坚持，否则 domain 很快会和 UI 耦合。

## Continue Watching Rules

第一阶段继续观看必须满足：

- 用户开始播放时可创建 continue session
- 用户之后可通过 quick re-entry 回到继续观看
- `video.continue` outcome 默认应具备 `docked` 倾向
- 用户可 dismiss continue 结果

第一阶段暂不强求：

- 精确到秒级持续上报
- 多设备同步播放位置
- 完整播放进度时间轴

MVP 阶段可先支持：

- 开始观看
- 简单记录最近一次位置或仅记录“可继续”

## Watch Rules

第一阶段更新提醒必须满足：

- 用户能在播放或候选结果上启用 watch
- watch relation 落库
- 后台 job 可查询活跃 watch
- 命中更新后能唤醒原线程或创建相关后续事件

第一阶段暂不强求：

- 全量剧集元数据维护
- 复杂番剧/季/集关系图
- 多平台智能比对

## Sync Path Rules

第一阶段同步视频链路只允许：

- 轻量搜索
- 解析为 playback URL
- 创建 continue relation
- 创建 watch relation

同步链路中不做：

- 长时间爬站
- 多轮 agent 浏览
- 大规模候选去重

这些都属于后续异步扩展。

## Failure Rules

视频 domain 失败时必须返回明确业务错误，不允许：

- 假装有候选
- 假装已解析可播放地址
- 假装已保存 continue
- 假装已创建 watch

允许的失败类型建议包括：

- `VIDEO_SOURCE_NOT_SUPPORTED`
- `VIDEO_PAYLOAD_INVALID`
- `VIDEO_PLAYBACK_RESOLVE_FAILED`
- `VIDEO_CONTINUE_NOT_FOUND`
- `VIDEO_WATCH_CREATE_FAILED`

## Review Checklist

提交评审时，应重点检查：

- 当前 `proxy-engine` 与 source adapter 是否被正确内化到新架构
- video domain 是否已清晰拆成 search / playback / continue / watch / thread bridge
- continue 和 watch 是否真正落库而不是前端临时态
- capability 是否只是 domain service 的入口，而不是业务规则本体
- 同步链路是否仍然足够轻

## Next Build Document

下一份建议继续写：

- `index-ai-build-06.md`

主题建议为：

- 实际开发阶段的目录初始化、依赖安装和首批代码文件清单
