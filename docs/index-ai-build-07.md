# Super Assistant Build 07: Proxy Migration And Minimal Playback Loop

## Scope

本文件定义第二批实现的具体范围：

- 将当前仓库 `VideoProxy/` 子目录中的 proxy/source adapter 能力内化进主应用
- 打通第一条真实视频播放闭环
- 让聊天页能够从标准 outcome 进入可播放结果
- 在最小范围内落 continue watching

本文件是第一批 bootstrap 完成后的直接开发说明，不再停留在原则层。

## Batch 2 Goal

第二批唯一目标是打通最小真实播放闭环：

`video.options -> video.playback -> browser play -> continue watching`

同时满足：

- `VideoProxy/` 子目录中的已复制 proxy 代码已可作为主应用内化来源
- `video.resolve-playback` capability 可真实工作
- 播放结果以标准 outcome 形式进入聊天页
- 用户可以从聊天页继续上次视频事项

一句话概括：

第二批不是做完整视频助手，而是把“结构化结果对象”第一次真正接到“可播放视频能力”上。

## Required Outcome Of Batch 2

第二批完成后，系统至少应具备：

- 当前仓库内存在可运行的 proxy / source adapter 代码
- 聊天页可显示 `video.options` 结果
- 用户可点击候选触发 `video.play`
- 系统可返回 `video.playback` outcome
- 播放器可消费 `playbackUrl`
- 系统可为该播放结果创建或更新 continue session
- 聊天页存在 `video.continue` 入口

## Hard Boundaries

第二批明确不做：

- 复杂全站视频搜索
- 多 source 智能去重
- 全量追更系统
- 精确秒级播放进度同步
- 完整 watch scheduler
- 多线程并发播放管理

第二批只做“真实播放”这一条链。

## Implementation Order

第二批开发顺序固定如下：

1. 内化 `VideoProxy/` 子目录中的 proxy/source adapter 代码
2. 让旧 proxy 在当前仓库内可编译、可请求
3. 实现 `VideoPlaybackResolveService`
4. 实现 `video.resolve-playback` capability
5. 实现 `video.play` action handler
6. 生成 `video.playback` outcome
7. 在前端接入 `VideoPlaybackRenderer`
8. 实现最小 continue session 持久化
9. 接入 `VideoContinueRenderer` 和 quick re-entry

## Step 1: Internalize VideoProxy Code Into Main App

### Source Of Migration

来源固定为当前仓库已复制的 `VideoProxy/` 子目录中的以下能力：

- source adapter 解析
- proxy engine
- m3u8 rewrite
- proxy route contract

### Target Directory

迁入当前仓库后，代码应固定放在：

```text
src/server/media-proxy/
  proxy-engine.ts
  sources/
    registry.ts
    types.ts
    anime1.ts
    moovie.ts
```

### Migration Rule

必须遵守：

- 复制代码到当前仓库
- 调整 import 到当前仓库路径
- 不允许运行时继续引用旧仓库路径

### Batch 2 Acceptance

迁移完成的最低标准是：

- TypeScript 编译通过
- `getSourceAdapter()` 可正常导出
- `proxyBySource()` 可被当前仓库调用

## Step 2: Recreate Minimal Proxy Routes In Kanalabs

第二批必须在当前仓库重新建立最小 proxy route。

建议新增：

```text
src/routes/api.proxy.$sourceId.ts
src/routes/api.proxy.video.ts
```

说明：

- 这两个 route 在第二批是基础设施，不是聊天 API
- 它们负责播放器最终消费的媒体访问链路

### Requirement

第二批必须保证：

- 当前仓库能自己生成 `/api/proxy/...` URL
- 当前仓库自己能响应该 URL
- 聊天页生成的 `video.playback` outcome 指向的是当前仓库 route

## Step 3: Implement VideoPlaybackResolveService

这是第二批最核心的业务 service。

### Responsibility

将：

- 结构化 source payload
- 或 video candidate 选项

解析为：

- 标准 `ResolvedPlayback`
- 可直接供播放器消费的 `playbackUrl`

### File

```text
src/server/domain/video/playback-resolve-service.ts
```

### Minimum Contract

```ts
export type ResolvedPlayback = {
  videoKey: string
  title: string
  sourceId: string
  playbackUrl: string
  posterUrl?: string | null
  metadata?: Record<string, unknown>
}
```

### Required Methods

第二批至少实现两个入口：

- `resolvePlaybackFromSourcePayload()`
- `resolvePlaybackFromCandidate()`

其中：

- `resolvePlaybackFromSourcePayload()` 必须是真实可用
- `resolvePlaybackFromCandidate()` 第一阶段可先依赖 mock/curated candidate 的 `sourcePayload`

### Important Constraint

service 不直接返回 UI 卡片，只返回标准业务结果。

## Step 4: Implement `video.resolve-playback` Capability

### File

```text
src/server/capabilities/video-resolve-playback.ts
```

### Responsibility

桥接 AI / action 层与 `VideoPlaybackResolveService`。

### Input Rule

第二批 capability 输入应收敛为两种：

- source payload
- selected candidate

### Output Rule

capability 输出必须是标准化 `ResolvedPlayback`，不能输出 route response 原文。

## Step 5: Implement `video.play` Action Handler

### File

```text
src/server/hono/routes/action-execute.ts
```

### Responsibility

当用户点击：

- 推荐卡上的播放
- 候选列表中的某一项
- continue watching 的继续播放

系统必须走统一 `video.play` action。

### Required Flow

1. 校验 action 归属当前用户
2. 读取 action input
3. 调用 `video.resolve-playback` capability 或直接使用已有 resolved playback
4. 生成新的 `video.playback` outcome
5. 更新 thread current outcome
6. 写入/更新 continue session
7. 返回标准 outcome JSON

## Step 6: Generate Canonical `video.playback` Outcome

### Required Shape

第二批 `video.playback` outcome 至少必须包含：

- `type = video.playback`
- `state = prepare`
- `title`
- `summary`
- `reason`
- `payload.playbackUrl`
- `payload.videoKey`
- `payload.sourceId`

### Example

```json
{
  "type": "video.playback",
  "state": "prepare",
  "title": "开始播放",
  "summary": "已为你准备好可播放结果。",
  "reason": "你选择了第一个候选项。",
  "payload": {
    "videoKey": "video_1",
    "sourceId": "anime1",
    "playbackUrl": "/api/proxy/anime1?...",
    "posterUrl": null
  },
  "persistence": "immediate"
}
```

## Step 7: Implement Frontend Playback Rendering

### Required Renderer

```text
src/app/chat/renderers/video-playback-renderer.tsx
```

### Responsibility

消费标准 `video.playback` outcome，并渲染：

- 标题
- 摘要
- 一个可嵌入或可展开的播放器壳
- 可选的继续/稍后动作

### Player Integration Rule

播放器优先复用当前项目已验证过的：

- HTML5 `<video>`
- 必要时 HLS / Vidstack 兼容方案

但前端播放器组件必须只依赖 `playbackUrl`，不能知道 source adapter 细节。

### Suggested Files

```text
src/app/player/components/video-player-shell.tsx
src/app/chat/renderers/video-playback-renderer.tsx
```

## Step 8: Implement Minimal Continue Watching Persistence

### Minimum Goal

第二批 continue watching 只要求做到：

- 发生 `video.play` action 时创建或更新 continue session
- 记录最近一次可继续的视频事项
- 能在后续重新生成 `video.continue` outcome

### Not Required Yet

- 秒级进度同步
- 播放时实时 heartbeat
- 多设备进度 merge

### Batch 2 Save Rule

第二批可先在以下时机更新 continue：

- 用户第一次进入播放时
- 用户再次点击继续播放时

如果要记录位置，第二批可以接受简单策略：

- 默认 `position_seconds = 0`
- 后续再扩精确进度

## Step 9: Expose Continue Through Chat Surface

### Required Renderer

```text
src/app/chat/renderers/video-continue-renderer.tsx
```

### Required Exposure Paths

第二批至少要让 continue 出现在两个位置：

- 当前线程中的 `video.continue` outcome
- `QuickReentryArea`

### Required Action

continue 入口必须统一触发：

- `video.continue-playback`

并最终仍回到 `video.play` / `video.playback` 流程。

## Mock / Curated Search Rule For Batch 2

第二批仍然接受 `mock / curated` 搜索方案。

也就是说：

- `video.search` 不要求真正完成站点搜索
- 但其返回候选必须能进一步走到真实 playback resolve

推荐做法：

- curated candidate 中直接携带 `sourceId` + `sourcePayload`
- 这样用户从候选点击后即可走真实 `video.resolve-playback`

## Required Files In Batch 2

第二批至少应新增或真正填充以下文件：

```text
src/server/media-proxy/proxy-engine.ts
src/server/media-proxy/sources/registry.ts
src/server/media-proxy/sources/types.ts
src/server/media-proxy/sources/anime1.ts
src/server/media-proxy/sources/moovie.ts

src/routes/api.proxy.$sourceId.ts
src/routes/api.proxy.video.ts

src/server/domain/video/playback-resolve-service.ts
src/server/domain/video/playback-session-service.ts
src/server/domain/video/continue-service.ts

src/server/capabilities/video-resolve-playback.ts

src/app/player/components/video-player-shell.tsx
src/app/chat/renderers/video-playback-renderer.tsx
src/app/chat/renderers/video-continue-renderer.tsx
```

## Batch 2 Explicitly Deferred

第二批明确仍然暂缓：

- `video.create-watch` 的真实后台轮询
- `video.search` 的真实站点搜索
- AI 驱动的复杂推荐
- 全量 thread reawaken 策略
- 真正播放器进度上报 API

## Batch 2 Success Definition

第二批成功的最低标准是：

- 用户可以在聊天页看到 `video.options`
- 用户点击后能得到 `video.playback`
- `video.playback` 能真正播放
- 系统会留下一个可继续的 `video.continue`
- 所有这些都发生在当前仓库内，不依赖旧仓库运行时

## Review Checklist

提交第二批代码评审时，应重点检查：

- 旧 proxy 能力是否已彻底迁入当前仓库
- `video.resolve-playback` 是否真实可用
- `video.play` action 是否已经接通完整链路
- `video.playback` outcome 是否已成为唯一播放器输入来源
- continue session 是否真正落库
- 前端播放器是否只依赖 `playbackUrl`

## Next Build Document

下一份建议继续写：

- `index-ai-build-08.md`

主题建议为：

- 第三批实现：最小 AI chat orchestration 与 `video.options -> video.playback` 真实对话链路

## Related Build Documents

- [index-ai-build-08.md](/Users/ben/Documents/workspace/project/kanalabs/docs/index-ai-build-08.md)
  第三批实现：最小 AI chat orchestration 与 `video.options -> video.playback` 真实对话链路。
