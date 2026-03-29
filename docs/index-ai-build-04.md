# Super Assistant Build 04: Frontend Renderer Contract And Chat Surface State

## Scope

本文件定义第一阶段视频服务 MVP 的前端 renderer contract 与超级聊天页状态组织方案。

目标是让前端开发、后端开发与 AI 编排层对以下问题形成统一约束：

- SSE 事件进入前端后如何落地为状态
- outcome/action 如何被渲染
- 超级聊天页如何组织 active thread、docked results、thread summaries 和 quick re-entry
- Base UI 与 Tailwind CSS 在这里如何使用

本文件不展开：

- 数据库 schema
- API route 实现
- 模型 prompt 设计

## Fixed Assumptions

本文件建立在以下前提之上：

- Web 使用 `TanStack Start`
- UI primitive 使用 `@base-ui-components/react`
- 样式使用 `tailwindcss`
- chat 主链路使用 `SSE`
- 前端只消费标准 `thread / outcome / action / event`

## Frontend Thesis

第一阶段前端的目标不是做一个聊天窗口，而是做一个能稳定承载：

- 当前线程
- 结构化结果
- 动作闭环
- 持续停靠
- 快捷继续

的超级聊天页。

一句话概括：

前端层必须把 SSE 事件还原为稳定的线程状态和结果对象，再通过少量固定 renderer 消费；UI 不直接依赖模型输出，而依赖产品协议。

## Frontend Module Structure

建议固定如下目录：

```text
src/app/
  chat/
    components/
      chat-page.tsx
      active-thread.tsx
      docked-panel.tsx
      quick-reentry-bar.tsx
      thread-summary-list.tsx
    hooks/
      use-chat-stream.ts
      use-thread-state.ts
      use-thread-list.ts
    renderers/
      registry.tsx
      system-message-renderer.tsx
      video-recommendation-renderer.tsx
      video-options-renderer.tsx
      video-playback-renderer.tsx
      video-continue-renderer.tsx
      video-watch-renderer.tsx
    state/
      chat-surface-store.ts
      reducers.ts
      selectors.ts
    types.ts
  player/
    components/
      video-player-shell.tsx
      continue-chip.tsx
```

约束：

- `renderers/` 只放结果对象 renderer
- `state/` 只放聊天页状态模型与 reducer
- `hooks/` 负责 API / SSE 接入与状态桥接
- 业务页面不直接解析 SSE 原始文本流

## Canonical Frontend Types

前端第一阶段必须固定三类核心对象：

### Thread View Model

```ts
export type ThreadView = {
  id: string
  title: string
  status: 'active' | 'docked' | 'waiting_user' | 'waiting_system' | 'resolved'
  priority: 'primary' | 'secondary' | 'queued' | 'silent'
  lastActivityAt: string
}
```

### Outcome View Model

```ts
export type OutcomeView = {
  id: string
  threadId: string
  type:
    | 'system.message'
    | 'video.recommendation'
    | 'video.options'
    | 'video.playback'
    | 'video.continue'
    | 'video.watch'
  state: 'inform' | 'suggest' | 'prepare' | 'execute' | 'confirm'
  title: string
  summary?: string
  reason?: string
  payload: unknown
  persistence: 'immediate' | 'short_lived' | 'ongoing'
  isDocked: boolean
}
```

### Action View Model

```ts
export type OutcomeActionView = {
  id: string
  threadId: string
  outcomeId: string
  type:
    | 'video.play'
    | 'video.choose-option'
    | 'video.continue-playback'
    | 'video.watch-enable'
  label: string
  status: 'available' | 'executed' | 'disabled' | 'expired'
  requiresConfirmation: boolean
}
```

说明：

- `OutcomeActionView` 只承载 outcome-level action
- `thread.snooze` 属于 thread-level control，不应要求 `outcomeId`
- 若 UI 需要在结果附近展示 snooze 入口，也应走独立 thread control state，而不是写入 `outcome_actions`

## Chat Surface State Shape

第一阶段聊天页状态应明确建模，不允许散落在多个局部组件中。

推荐状态形态：

```ts
export type ChatSurfaceState = {
  activeThreadId: string | null
  threadsById: Record<string, ThreadView>
  outcomesById: Record<string, OutcomeView>
  actionsById: Record<string, OutcomeActionView>
  threadOutcomeIds: Record<string, string[]>
  outcomeActionIds: Record<string, string[]>
  messageDrafts: Record<string, string>
  toolStatuses: Record<string, { tool: string; status: string; message?: string }>
  quickReentryThreadIds: string[]
}
```

说明：

- 前端应采用 normalized state
- 不要把完整 UI 结构直接塞在 SSE handler 里拼
- renderer 从 selectors 读已归一化数据

## State Ownership Rules

第一阶段状态职责明确如下：

- `SSE` 只负责事件输入
- `reducers` 负责事件归一化入库
- `selectors` 负责给页面和 renderer 提供消费视图
- `components` 只负责渲染和触发 action

禁止：

- renderer 里直接维护协议状态
- 页面组件里直接解析 raw SSE event
- 多处重复组装 thread / outcome / action 关系

## SSE To Store Mapping

前端必须固定以下映射关系。

### `message-start`

- 初始化 `messageDrafts[id] = ''`

### `message-delta`

- 追加到 `messageDrafts[id]`

### `message-end`

- 仅结束当前流式文本 buffer
- 最终 assistant 文本必须以后续 `outcome-upsert(type = system.message)` 为唯一持久化来源
- 清理 draft buffer

### `outcome-upsert`

- 写入 `outcomesById`
- 维护 `threadOutcomeIds`

### `action-upsert`

- 写入 `actionsById`
- 维护 `outcomeActionIds`

### `thread-state`

- 写入 `threadsById`
- 视情况更新 `activeThreadId`

### `tool-status`

- 更新 `toolStatuses[threadId]`

### `done`

- 将当前流标记为完成

## Store Update Policy

第一阶段建议采用 reducer 驱动，不建议直接依赖很多局部 `useState`。

推荐形式：

```ts
type ChatSurfaceEvent =
  | { type: 'message-start'; payload: { id: string; role: 'assistant' } }
  | { type: 'message-delta'; payload: { id: string; delta: string } }
  | { type: 'message-end'; payload: { id: string } }
  | { type: 'outcome-upsert'; payload: OutcomeView }
  | { type: 'action-upsert'; payload: OutcomeActionView }
  | { type: 'thread-state'; payload: ThreadView }
  | { type: 'tool-status'; payload: { threadId: string; tool: string; status: string; message?: string } }
  | { type: 'done'; payload: { threadId: string } }
```

## Required Renderers

第一阶段只允许以下 renderer：

- `SystemMessageRenderer`
- `VideoRecommendationRenderer`
- `VideoOptionsRenderer`
- `VideoPlaybackRenderer`
- `VideoContinueRenderer`
- `VideoWatchRenderer`

不允许第一阶段边开发边新增大量新 renderer 类型。

## Renderer Registry Contract

必须通过固定 registry 做 outcome type -> component 映射。

建议骨架：

```tsx
// src/app/chat/renderers/registry.tsx
import { SystemMessageRenderer } from './system-message-renderer'
import { VideoRecommendationRenderer } from './video-recommendation-renderer'
import { VideoOptionsRenderer } from './video-options-renderer'
import { VideoPlaybackRenderer } from './video-playback-renderer'
import { VideoContinueRenderer } from './video-continue-renderer'
import { VideoWatchRenderer } from './video-watch-renderer'

export const outcomeRendererRegistry = {
  'system.message': SystemMessageRenderer,
  'video.recommendation': VideoRecommendationRenderer,
  'video.options': VideoOptionsRenderer,
  'video.playback': VideoPlaybackRenderer,
  'video.continue': VideoContinueRenderer,
  'video.watch': VideoWatchRenderer,
} as const
```

## Renderer Input Contract

每个 renderer 必须只接收：

- `outcome`
- `actions`
- `thread`
- `onAction`

推荐接口：

```ts
export type OutcomeRendererProps = {
  thread: ThreadView
  outcome: OutcomeView
  actions: OutcomeActionView[]
  onAction: (actionId: string, input?: unknown) => Promise<void>
}
```

禁止 renderer 自行：

- 发 SSE 请求
- 直接调模型
- 自己拼 route URL
- 直接查 session

## Page Layering Rules

超级聊天页第一阶段必须在页面结构上体现以下角色：

- `ActiveThreadArea`
- `DockedResultArea`
- `ThreadSummaryArea`
- `QuickReentryArea`
- `ComposerArea`

这些区域可以视觉上简化，但角色不应缺失。

## Active Thread Rules

`ActiveThreadArea` 只展示当前活跃线程内容。

必须包含：

- 当前线程标题
- 按时间顺序的消息和结果对象
- 当前工具状态
- 当前动作出口

禁止：

- 直接在主流中混入其他线程完整内容
- 同时展开多个线程主流

## Docked Result Rules

`DockedResultArea` 只展示持续价值较高的结果对象摘要。

MVP 阶段适合进入 docked 的对象包括：

- `video.continue`
- `video.watch`
- 明确被用户稍后处理的视频推荐结果

不适合进入 docked 的对象：

- 普通解释文本
- 临时错误提示
- 已完成且无后续价值的一次性播放结果

## Thread Summary Rules

`ThreadSummaryArea` 只负责展示其他线程的压缩状态，不负责完整交互。

每个摘要项至少展示：

- 线程标题
- 当前状态
- 最近活动时间
- 一个主要继续动作

## Quick Re-entry Rules

`QuickReentryArea` 只放高价值快速继续入口。

MVP 阶段来源只允许三类：

- 最近继续观看
- 最近停靠的高价值线程
- 明确存在待处理动作的线程

禁止：

- 把 thread list 全量塞进 quick re-entry
- 把所有 watch 都做成快捷入口

## Action Execution Flow

前端执行 action 的统一流程应为：

1. 用户点击结果对象动作
2. 前端调用 `POST /api/actions/:actionId`
3. 返回新的 outcome / thread state
4. store 更新
5. UI 自动重渲染

不允许：

- UI 组件自己猜 action 成功后的状态
- 只靠 optimistic UI 不等服务端结果

MVP 阶段可以做轻量 optimistic loading，但最终状态必须以服务端返回为准。

## Base UI Usage Rules

第一阶段基础交互组件统一优先采用 `Base UI`。

推荐使用场景：

- dialog
- popover
- menu
- tooltip
- button primitive
- input primitive

目标是：

- 保持可访问性
- 避免自行造底层交互轮子
- 给结果对象 renderer 留出业务自由度

## Tailwind CSS Usage Rules

第一阶段样式统一用 `Tailwind CSS` 组织。

要求：

- 页面布局优先使用 Tailwind utility class
- renderer 样式也优先走 Tailwind
- 避免引入 CSS-in-JS 作为主方案
- 允许保留现有全局样式，但新页面结构优先逐步迁移到 Tailwind 体系

说明：

- 现有项目仍有 `src/styles.css`
- MVP 阶段允许 coexist
- 但新开发的聊天页和 renderer 优先按 Tailwind 写

## Suggested Component Split

建议将页面和 renderer 解耦为：

```text
ChatPage
  ActiveThread
    OutcomeList
      OutcomeRenderer
  DockedPanel
  ThreadSummaryList
  QuickReentryBar
  ChatComposer
```

好处：

- 线程主流不与停靠逻辑耦合
- renderer 可独立演进
- quick re-entry 不会侵入主线程组件

## MVP Non-Goals

第一阶段前端明确不做：

- 完整多页面信息架构
- 通用可视化 dashboard
- 大量领域式 tab 导航
- 复杂拖拽布局
- 丰富主题系统
- 复杂动画系统

第一阶段只要求：

- 聊天页稳定
- 结果对象稳定
- 动作闭环稳定
- 继续与追更路径稳定

## Review Checklist

提交评审时，应重点检查：

- 前端是否只消费标准协议
- renderer registry 是否已经稳定
- active / docked / summary / quick re-entry 是否已经清楚分层
- Base UI 与 Tailwind 是否被正确使用
- 线程状态是否只在统一 store 中维护
- action 执行是否真正走统一 contract

## Next Build Document

下一份建议继续写：

- `index-ai-build-05.md`

主题建议为：

- 视频搜索、解析、播放、继续观看、更新提醒的 domain service 设计

## Related Build Documents

- [index-ai-build-05.md](/Users/ben/Documents/workspace/project/kanalabs/docs/index-ai-build-05.md)
  视频搜索、解析、播放、继续观看、更新提醒的 domain service 设计。
