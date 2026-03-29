# Super Assistant Build 08: Minimal AI Chat Orchestration And Real Dialog Loop

## Scope

本文件定义第三批实现的具体范围：

- 将真实聊天输入接入 AI orchestration
- 通过 `video.search` 生成 `video.options`
- 通过用户点击动作进入 `video.playback`
- 形成第一条真正可跑通的对话式视频服务链

这一步的目标不是“做完整 AI 助手”，而是把前两批已经搭好的：

- 数据库
- API
- SSE
- capability registry
- proxy/playback

真正连成一条可用的用户路径。

## Batch 3 Goal

第三批唯一目标是打通第一条真实对话链：

`chat input -> AI orchestration -> video.search -> video.options -> video.play -> video.playback`

同时满足：

- 用户通过超级聊天页输入自然语言
- 后端通过 LLM 编排但不越权
- 结果对象通过 SSE 流式进入前端
- 用户点击候选后能真实播放

一句话概括：

第三批是把“聊天页作为统一入口”的产品主张第一次真正验证出来。

## Required Outcome Of Batch 3

第三批完成后，系统至少应具备：

- `/api/chat/stream` 可接收真实用户输入
- orchestration 能输出 `assistantMessage + capabilityCalls + outcomeDrafts`
- `video.search` capability 能返回 mock / curated 但可继续的候选
- SSE 能推送一条 `system.message` 和一组 `video.options`
- 用户点击某个候选后能触发 `video.play`
- 系统返回 `video.playback`
- 前端在同一线程中渲染整个过程

## Hard Boundaries

第三批明确不做：

- 多轮复杂 agent 自主规划
- 通用多能力混合编排
- 复杂 recommendation ranking
- 自由网页搜索
- 自动 watch 创建
- 复杂主动消息插入

第三批只做：

- 一条同步对话路径
- 一个最小 capability 集合
- 一个可解释、可调试、可回放的对话闭环

## Batch 3 Required User Path

### Path 1: Free-text To Options

用户输入：

- “今晚想看点轻松的”
- “给我找个短一点的动画”
- “找某剧第 3 集”

系统必须：

1. 创建或复用线程
2. 生成 assistant 文本
3. 产出 `video.options` outcome
4. 产出每个候选的可点击 action

### Path 2: Option To Playback

用户点击候选后，系统必须：

1. 执行 `video.play`
2. 调用 `video.resolve-playback`
3. 生成 `video.playback` outcome
4. 在同一线程内返回播放结果

这是第三批必须跑通的最小闭环。

## Batch 3 Dependency On Previous Batches

第三批默认以下能力已存在：

- Build 06 的 bootstrap 骨架
- Build 07 的 proxy migration 和最小 playback loop

如果第二批的以下内容尚未完成，第三批不应开始：

- 当前仓库内 proxy route 可用
- `video.resolve-playback` capability 可用
- `video.playback` outcome renderer 可用

## Orchestration Scope Freeze

第三批 orchestration 只允许处理一个非常窄的任务集合：

- `recommend video`
- `search video`
- `continue video`

明确不处理：

- watch 创建
- snooze
- 多领域任务混合
- 复杂用户画像推理

这样可以确保：

- prompt 足够短
- capability 决策足够小
- 可调试性足够高

## Canonical Orchestration Flow

第三批必须固定以下执行流程：

1. 用户向 `/api/chat/stream` 发送消息
2. 服务端加载当前线程摘要、最近消息、轻量 memory summaries
3. 调用 AI orchestration 生成结构化编排结果
4. 若输出 `video.search` capability call，则执行 capability
5. 将 capability 输出封装为 `video.options` outcome
6. 通过 SSE 输出：
   - assistant 文本
   - `video.options`
   - 对应 actions
7. 用户点击 action
8. 服务端执行 `video.play`
9. 调用 `video.resolve-playback`
10. 写入 `video.playback`
11. 前端渲染播放器

这个流程不允许在中途出现“模型直接生成 playbackUrl”这类越权行为。

## Required AI Output Contract For Batch 3

第三批 AI 输出合同应继续限定为：

```ts
type ChatOrchestrationOutput = {
  assistantMessage: string
  capabilityCalls: Array<{
    id: 'video.search' | 'video.load-continue'
    input: unknown
  }>
  outcomeDrafts: Array<{
    type: 'video.options' | 'video.continue'
    state: 'inform' | 'suggest' | 'prepare'
    title: string
    summary?: string
    reason?: string
    payload: unknown
    persistence: 'immediate' | 'short_lived' | 'ongoing'
  }>
}
```

说明：

- `assistantMessage` 是 assistant 文本的唯一 AI 输出字段
- 应用层负责把 `assistantMessage` 折叠成一个 `system.message` outcome
- 第三批不允许 AI 直接输出 `video.playback`
- `video.playback` 必须来自 action + resolve

## Prompt Scope For Batch 3

第三批 system prompt 必须进一步收窄，明确写死：

- 你是视频助手的最小编排层
- 你只能使用 `video.search` 和 `video.load-continue`
- 你不能自己编造播放地址
- 当用户要求直接播放但没有已解析资源时，应先给出候选
- 当用户要求继续上次视频时，优先尝试 `video.load-continue`

第三批不追求 prompt 通用性，只追求第一条链稳定。

## Capability Set For Batch 3

第三批同步链路实际启用的 capability 只允许：

- `video.search`
- `video.load-continue`
- `video.resolve-playback`（仅 action 阶段使用，不在首轮 chat orchestration 直接调用）

说明：

- `video.resolve-playback` 属于 action 阶段能力
- 这样可以保持“先选、再播”的清晰分工

## `video.search` Contract For Batch 3

第三批 `video.search` 的返回必须能直接支撑 `video.options` 渲染和后续播放。

推荐候选结构：

```ts
type VideoCandidate = {
  videoKey: string
  title: string
  sourceId: string
  summary?: string
  posterUrl?: string | null
  sourcePayload: unknown
}
```

这里的关键是：

- `sourcePayload` 必须已经足够让后续走 `video.resolve-playback`
- 这就是第三批允许 `mock / curated` 的原因

## Required Backend Files For Batch 3

第三批必须真正填充这些文件：

```text
src/server/ai/orchestrator.ts
src/server/ai/prompts.ts
src/server/ai/schemas.ts

src/server/capabilities/video-search.ts
src/server/capabilities/video-load-continue.ts

src/server/domain/video/search-service.ts
src/server/domain/video/continue-service.ts
src/server/domain/video/thread-service.ts

src/server/hono/routes/chat-stream.ts
```

## Required Frontend Files For Batch 3

第三批必须真正填充这些文件：

```text
src/app/chat/hooks/use-chat-stream.ts
src/app/chat/components/chat-page.tsx
src/app/chat/components/active-thread.tsx
src/app/chat/renderers/system-message-renderer.tsx
src/app/chat/renderers/video-options-renderer.tsx
src/app/chat/renderers/video-continue-renderer.tsx
```

## Chat Stream Implementation Rule

第三批 `/api/chat/stream` 的实现原则：

- 允许一条请求内只生成一个 assistant 文本和一组 options
- 不要求一开始就支持复杂多轮工具流
- 优先保证流稳定、结构稳定、结果稳定

### Minimal Server Behavior

一条标准请求的返回顺序建议固定为：

1. `thread-state`
2. `message-start`
3. `message-delta`
4. `message-end`
5. `outcome-upsert` (`system.message`)
6. `outcome-upsert` (`video.options` 或 `video.continue`)
7. `action-upsert` 若干
8. `done`

这样前端可以稳定消费。

## Action Boundary Rule

第三批必须进一步冻结 action 边界：

- 首轮 chat orchestration 只负责“给候选”
- 真正进入播放必须通过独立 action

原因：

- 这样更符合 thread / outcome / action 分层
- 更利于调试
- 更利于将来插入确认、watch、continue 等后续动作

## Minimal `video.options` Outcome Shape

第三批的 `video.options` outcome 至少必须包含：

- `type = video.options`
- `state = suggest`
- `payload.items[]`

其中每个 item 至少应有：

- `videoKey`
- `title`
- `summary`
- `sourceId`

以及一个可映射到 action 的 candidate identity。

## Minimal Continue Path In Batch 3

第三批除了“搜索到播放”，还必须支持最小 continue path：

- 当用户说“继续上次那个”
- orchestration 尝试调用 `video.load-continue`
- 若找到 continue session，则生成 `video.continue`
- 用户点击继续后进入 `video.play`

这条路径能验证：

- 线程关系
- 轻量 memory
- quick re-entry 逻辑

## Error Behavior In Batch 3

第三批失败处理必须收敛：

### Search Failure

- 输出 `system.message`
- 不编造候选

### Continue Not Found

- 输出 `system.message`
- 文本明确告知没有可继续内容

### Playback Resolve Failure

- 发生在 action 阶段
- 返回标准 JSON error 或 fallback outcome
- 不伪造播放结果

## Batch 3 Debugging Requirement

第三批必须保证开发时可调试：

- 能记录 orchestration input
- 能记录 orchestration structured output
- 能记录 capability execution start/end
- 能在开发环境看到 SSE 事件顺序

第一阶段不追求观察平台，但至少要有清晰控制台日志。

## Batch 3 Success Definition

第三批成功的最低标准是：

- 用户输入一句自然语言
- 系统能生成一条 assistant 文本和一组 `video.options`
- 用户点击任意候选
- 系统返回并渲染 `video.playback`
- 用户刷新页面后，线程和结果仍能恢复
- 用户再次输入“继续上次那个”时，最小 continue 路径可用

## Review Checklist

提交第三批代码评审时，应重点检查：

- orchestration 是否被限制在最小范围
- `video.search` 是否真实返回了可继续的 candidate
- `video.playback` 是否仍然只通过 action 进入
- chat stream 的事件顺序是否稳定
- 前端是否真的在同一线程中展示“文本 -> 候选 -> 播放”
- continue path 是否能工作但没有引入过多复杂性

## Next Build Document

下一份建议继续写：

- `index-ai-build-09.md`

主题建议为：

- 第四批实现：最小 watch relation、线程唤醒与轻量主动服务

## Related Build Documents

- [index-ai-build-09.md](/Users/ben/Documents/workspace/project/kanalabs/docs/index-ai-build-09.md)
  第四批实现：最小 watch relation、线程唤醒与轻量主动服务。
