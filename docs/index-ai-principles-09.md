# Super Assistant Video MVP Technical Plan

## Scope

本文件不是产品原则补充，而是第一阶段视频服务 MVP 的具体技术方案。

目标是提供一份可以直接交给开发与评审的实现约束文档，内容包括：

- 明确锁定的技术选型
- 明确不采用的技术路线
- 可执行的目录结构
- 具体 API 方案
- 具体流式通信方案
- 数据库与表职责
- AI 编排边界
- 用户授权与商业能力预留

## Implementation Goal

第一阶段 MVP 的唯一业务目标：

通过超级聊天页完成视频服务闭环，使用户能够用自然语言完成：

- 找视频
- 选视频
- 播视频
- 稍后继续
- 订阅更新提醒

且整条流程由系统自己的线程、结果对象和播放器体验承接，不回退为传统视频站的信息组织方式。

## Locked Technical Choices

第一阶段技术方案明确锁定如下选型：

- 编码语言：`TypeScript`
- Web 产品壳：`@tanstack/react-start`
- Web 组件基础层：`@base-ui-components/react`
- Web 样式系统：`tailwindcss`
- 服务端 HTTP 层：`hono`
- 数据库：`PostgreSQL`
- ORM / schema / migration：`drizzle-orm` + `drizzle-kit`
- PostgreSQL driver：`postgres`
- chat 流式协议：`SSE`
- AI 编排层：`ai` + provider adapter
- 结构化输入输出：`zod`
- 后台轻任务：先用应用内 scheduler / cron，不引入重型 workflow runtime

第一阶段明确不采用：

- `Motia` 作为主 API 或主编排骨架
- `WebSocket` 作为 chat 主协议
- 多数据库主存
- vector DB 作为主事实存储
- agent runtime 作为同步请求主处理器

## Stack Decision Summary

### Frontend

- `@tanstack/react-start`
- `react`
- `@tanstack/react-router`
- `@base-ui-components/react`
- `tailwindcss`

职责：

- 超级聊天页
- 当前线程渲染
- 结果对象渲染
- 停靠区 / 摘要区 / 快捷继续区
- 播放器页面或内嵌播放器区域

### Backend

- `hono`
- `ai`
- `zod`

职责：

- `/api/chat/stream` 流式聊天入口
- 线程、结果、动作 API
- 视频 watch / reminder API
- webhook 与后续商业事件接入点

### Persistence

- `postgresql`
- `postgres`
- `drizzle-orm`
- `drizzle-kit`

职责：

- 用户、线程、结果、动作
- continue watching
- watch subscriptions
- 记忆摘要
- entitlement 预留

### Streaming

- `SSE`

职责：

- chat token streaming
- 结构化结果对象推送
- 线程状态更新
- 工具执行状态反馈

## Required Packages

主应用目标技术栈以 `TanStack Start` 与 React 为基础。若主应用尚未 scaffold，应先按 Build 06 完成初始化，再补充以下包：

```json
{
  "dependencies": {
    "@base-ui-components/react": "^1.0.0-beta.4",
    "hono": "^4.7.0",
    "ai": "^4.3.0",
    "@ai-sdk/openai": "^1.3.0",
    "dotenv": "^16.4.7",
    "drizzle-orm": "^0.39.0",
    "postgres": "^3.4.5",
    "zod": "^3.24.2"
  },
  "devDependencies": {
    "drizzle-kit": "^0.30.0"
  }
}
```

说明：

- provider 可以先用 `@ai-sdk/openai`
- 如果后续切换 provider，只替换 model adapter，不改业务内核

## Project Structure

第一阶段建议新增并固定如下目录结构：

```text
.agent.md

src/
  env.ts
  app/
    chat/
      types.ts
      state/
        chat-surface-store.ts
        reducers.ts
        selectors.ts
      hooks/
        use-chat-stream.ts
      renderers/
        registry.tsx
  db/
    client.ts
    schema/
      auth.ts
      user-profiles.ts
      threads.ts
      thread-messages.ts
      outcomes.ts
      outcome-actions.ts
      video-continue-sessions.ts
      video-watch-subscriptions.ts
      memory-summaries.ts
      entitlements.ts
      billing-events.ts
      enums.ts
  server/
    hono/
      app.ts
      middleware/
        auth.ts
      routes/
        chat-stream.ts
        threads-index.ts
        thread-detail.ts
        thread-snooze.ts
        action-execute.ts
        watch-create.ts
        session-me.ts
        webhook-polar.ts
    ai/
      provider.ts
      orchestrator.ts
      prompts.ts
      models.ts
      schemas.ts
    capabilities/
      types.ts
      registry.ts
      video-search.ts
      video-resolve-playback.ts
      video-create-watch.ts
      video-load-continue.ts
    jobs/
      watch-check.ts
  routes/
    __root.tsx
    index.tsx
    api.chat.stream.ts
    api.threads.index.ts
    api.threads.$threadId.ts
    api.threads.$threadId.snooze.ts
    api.actions.$actionId.ts
    api.watch.index.ts
    api.me.session.ts
    api.webhooks.polar.ts
```

约束：

- `server/domain` 放业务内核
- `server/capabilities` 放具体能力实现
- `server/ai` 只处理模型交互与编排
- `db/schema` 只定义表
- `routes` 只承担 Web route 和 API route 暴露
- Web 基础交互组件优先使用 `Base UI`
- Web 样式统一通过 `Tailwind CSS` 组织

## MVP Domain Boundaries

第一阶段只实现以下领域对象：

- `User`
- `Thread`
- `Outcome`
- `OutcomeAction`
- `VideoWatch`
- `ContinueWatching`
- `MemorySummary`
- `Entitlement`

第一阶段明确不实现：

- 多租户组织模型
- 家庭成员共享
- 复杂权限矩阵
- 完整 recommendation graph
- 全量 agent task graph

## Canonical Outcome Types For MVP

第一阶段只支持以下结果类型：

- `video.recommendation`
- `video.options`
- `video.playback`
- `video.continue`
- `video.watch`
- `system.message`

这些结果类型必须和前面原则文档保持一致，不新增无必要变种。

## Canonical Action Types For MVP

第一阶段只支持以下动作类型：

- `video.play`
- `video.choose-option`
- `video.continue-playback`
- `video.watch-enable`

动作设计要求：

- 每个动作必须可追踪
- 每个动作必须可回放到线程历史
- 每个动作必须可映射为 UI 上的明确按钮

## Database Plan

第一阶段 PostgreSQL 使用单库方案。

### Required Tables

#### `users`

职责：

- 基础用户身份
- 时区
- 语言
- 基础设置

#### `threads`

职责：

- 一条服务线程的主记录
- 当前状态
- 当前主 outcome
- 最后活动时间
- 是否停靠

#### `thread_messages`

职责：

- 记录原始用户消息与系统文本消息
- 保留聊天上下文来源
- 不承担长期记忆角色

#### `outcomes`

职责：

- 所有结构化结果对象
- outcome type
- thread 归属
- state
- payload
- persistence intent

#### `outcome_actions`

职责：

- 每个 outcome 的可执行动作
- 动作状态
- 是否需要确认
- 触发后写入什么事件

#### `video_continue_sessions`

职责：

- 用户视频继续观看关系
- 当前播放位置
- 最近播放 outcome
- 最近播放时间

#### `video_watch_subscriptions`

职责：

- 用户已开启的更新提醒
- 视频标识或外部标识
- 上次检测状态
- 是否激活

#### `memory_summaries`

职责：

- 第一阶段轻量偏好和关系摘要
- 只存可服务未来的摘要

#### `entitlements`

职责：

- 商业权限真相源预留
- 当前虽然可以简单实现，但表必须提前存在

#### `billing_events`

职责：

- 预留商业事件接入
- MVP 可以先不消费，但应保留基础结构

## Drizzle Direction

第一阶段数据库访问要求：

- 所有表都通过 Drizzle schema 定义
- 禁止散乱 SQL 写在 route handler 中
- route 只能调用 domain service
- domain service 再调用 repository / query helpers

推荐最小初始化文件：

```ts
// src/db/client.ts
import { env } from '../env'
import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'

const client = postgres(env.DATABASE_URL)

export const db = drizzle(client)
```

## Environment And Secret Rule

第一阶段必须固定以下规则：

- 仓库根目录新增 `.agent.md`
- AI agent 禁止直接读取任何 `.env`、`.env.*`、`*.env`、`.xxx.env`
- 业务代码禁止散落直接读取 `process.env`
- 所有环境变量只允许在 `src/env.ts` 中集中声明和校验
- 校验失败时只报告缺失的 key，不输出任何 secret value

推荐最小骨架：

```ts
// src/env.ts
import 'dotenv/config'
import { z } from 'zod'

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  LLM_BASE_URL: z.string().url(),
  LLM_API_KEY: z.string().min(1),
  LLM_MODEL: z.string().min(1).default('openai/gpt-4.1-mini'),
  LLM_SMALL_MODEL: z.string().min(1).default('openai/gpt-4.1-mini'),
  DEFAULT_REFERER: z.string().url().optional(),
  DEFAULT_COOKIE: z.string().optional(),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  const missingKeys = parsed.error.issues.map((issue) => issue.path.join('.'))
  throw new Error(`Invalid environment configuration: ${missingKeys.join(', ')}`)
}

export const env = parsed.data
```

## API Plan

第一阶段 API 明确收敛为以下几类。

### 1. Chat Stream

`POST /api/chat/stream`

职责：

- 接收用户消息
- 绑定现有线程或创建新线程
- 调用 AI 编排层
- 以 SSE 持续推送消息、结果对象和动作

请求体：

```json
{
  "threadId": "optional-thread-id",
  "message": "今晚想看点轻松的",
  "clientContext": {
    "timezone": "Asia/Shanghai"
  }
}
```

### 2. Thread Detail

`GET /api/threads/:threadId`

职责：

- 拉取单条线程
- 返回线程当前状态
- 返回结果对象时间序列
- 返回停靠状态和可继续动作

### 3. Outcome Action

`POST /api/actions/:actionId`

职责：

- 执行一个 outcome action
- 例如播放、选项选择、继续观看、开启 watch

请求体：

```json
{
  "threadId": "thread_xxx",
  "input": {}
}
```

### 4. Watch Management

`POST /api/watch`

职责：

- 建立 watch subscription
- 供 UI 或 action handler 调用

### 5. Optional Webhook Entry

`POST /api/webhooks/polar`

职责：

- 预留 Polar webhook
- 第一阶段即使不启用支付，也应保留接口结构

## SSE Event Contract

第一阶段 SSE 不允许随意发事件名，必须收敛为固定协议。

### Required SSE Events

- `message-start`
- `message-delta`
- `message-end`
- `outcome-upsert`
- `action-upsert`
- `thread-state`
- `tool-status`
- `error`
- `done`

### Event Examples

```text
event: message-start
data: {"id":"msg_1","role":"assistant"}

event: message-delta
data: {"id":"msg_1","delta":"我给你找了三个适合今晚看的选项。"}

event: outcome-upsert
data: {"id":"outcome_1","type":"video.options","threadId":"thread_1","state":"suggest","payload":{...}}

event: action-upsert
data: {"id":"action_1","type":"video.choose-option","outcomeId":"outcome_1","label":"选择第一个"}

event: done
data: {"threadId":"thread_1"}
```

约束：

- UI 只订阅这套协议
- AI 编排层不能直接输出 UI 组件
- 必须先输出领域结果，再由前端 renderer 渲染

## AI Orchestration Plan

第一阶段 AI 只负责以下事情：

- 理解视频意图
- 选择能力调用顺序
- 生成 `system.message`
- 生成结构化 outcome draft

AI 明确不负责：

- 直接写数据库
- 直接控制播放器
- 直接生成 UI 组件
- 直接管理授权

### Initial Capability Set

第一阶段 capability registry 只注册以下能力：

- `video.search`
- `video.resolve-playback`
- `video.create-watch`
- `video.load-continue`

补充规则：

- `thread.snooze` 不是 capability
- `thread.snooze` 只作为 thread-level endpoint 存在

### Orchestration Pattern

建议采用：

1. 接收用户输入
2. 拉取线程上下文和轻量 memory summary
3. 调用 AI SDK 进行结构化编排
4. 若需要，调用一个或多个 capability
5. 生成最终 message + outcome list + action list
6. 通过 SSE 推给前端

### Runnable Skeleton

```ts
// src/server/ai/orchestrator.ts
import { streamText } from 'ai'
import { openai } from '@ai-sdk/openai'

export async function runChatOrchestration(input: {
  message: string
  threadContext: unknown
}) {
  return streamText({
    model: openai('gpt-4.1-mini'),
    system: `You are the orchestration layer for a video assistant.
Return assistant text and structured video outcomes only.`,
    prompt: input.message,
  })
}
```

说明：

- 这段骨架是可运行方向，不代表完整 MVP 实现
- 真正落地时必须再包一层 structured outcome builder

## Hono Plan

第一阶段明确选择 `Hono` 而不是 `Motia` 作为主 API 层。

### Hono Responsibilities

- API route composition
- middleware
- auth context
- SSE response
- webhook endpoints

### Minimal App Skeleton

```ts
// src/server/hono/app.ts
import { Hono } from 'hono'

export const apiApp = new Hono()

apiApp.post('/chat/stream', async (c) => {
  return c.text('not implemented', 501)
})
```

### TanStack Route Bridge

```ts
// src/routes/api.chat.stream.ts
import { createFileRoute } from '@tanstack/react-router'
import { apiApp } from '../server/hono/app'

export const Route = createFileRoute('/api/chat/stream')({
  server: {
    handlers: {
      POST: ({ request }) => apiApp.fetch(request),
    },
  },
})
```

同一阶段其余 route 文件命名必须保持和 Build 06 一致：

- `src/routes/api.threads.index.ts`
- `src/routes/api.threads.$threadId.ts`
- `src/routes/api.threads.$threadId.snooze.ts`
- `src/routes/api.actions.$actionId.ts`
- `src/routes/api.watch.index.ts`
- `src/routes/api.me.session.ts`
- `src/routes/api.webhooks.polar.ts`

## UI Rendering Plan

前端只认统一渲染协议，不直接认 AI provider 输出。

第一阶段 renderer 应只实现：

- `SystemMessageRenderer`
- `VideoRecommendationRenderer`
- `VideoOptionsRenderer`
- `VideoPlaybackRenderer`
- `VideoContinueRenderer`
- `VideoWatchRenderer`

这些 renderer 统一消费：

- outcome type
- state
- payload
- actions

第一阶段 Web UI 约束：

- 所有基础交互组件优先基于 `Base UI`
- 所有样式优先通过 `Tailwind CSS` 组织
- 不引入第二套大型组件库
- renderer 组件允许有业务样式，但不应绕开统一 Tailwind 设计约束

### Frontend Renderer Registry

```ts
// src/app/chat/renderers/registry.ts
export const outcomeRendererMap = {
  'system.message': 'SystemMessageRenderer',
  'video.recommendation': 'VideoRecommendationRenderer',
  'video.options': 'VideoOptionsRenderer',
  'video.playback': 'VideoPlaybackRenderer',
  'video.continue': 'VideoContinueRenderer',
  'video.watch': 'VideoWatchRenderer',
} as const
```

## Auth And User Consent

第一阶段即使不做复杂商业化，也必须保留基础授权边界。

### MVP Auth Scope

- 用户登录态
- 每个 action 绑定 userId
- watch / continue 只允许操作自己的线程

### MVP Consent Scope

- 是否允许创建 watch reminder
- 是否允许系统保留 continue watching

第一阶段不做复杂 capability consent UI，但服务端要预留检查位置。

## Payment And Entitlement Plan

第一阶段支付不是主链路，但商业能力层必须预留。

明确方案：

- Web 端支付：后续优先接 `Polar`
- 客户端支付：未来按平台规则接 `Stripe` 或原生 IAP
- 系统内部统一以 `entitlements` 为权限真相源

第一阶段要求：

- 创建 `entitlements` 与 `billing_events` 表
- 上层业务只读取 entitlement，不读取 provider-specific 对象
- 不在业务层泄漏 Polar / Stripe session 概念

## Background Jobs Plan

第一阶段只实现轻量后台任务，不引入 Motia。

### Required Jobs

- `watch-check`
  检测用户已订阅视频是否有更新
- `thread-reminder-dispatch`
  派发稍后继续提醒

### Scheduling Direction

- 开发环境先允许通过手动命令触发
- 生产环境再接 cron / scheduler

第一阶段不做：

- 复杂 DAG workflow
- 多 agent 协作编排
- 通用任务平台

## Explicit MVP Non-Goals

第一阶段明确不做：

- 多端原生客户端
- Stripe / Polar 完整计费中心
- Motia 主导系统架构
- 通用 life assistant 多领域并发实现
- 全量向量检索平台
- 重型个性化推荐系统
- 视频完整内容库和运营后台
- WebSocket 双向实时体系

## Review Checklist For Claude

这份方案提交评审时，应重点审查以下问题：

- 线程、结果对象、动作三者边界是否足够清晰
- AI 编排层是否被正确限制在模型交互范围内
- SSE 协议是否足够稳定且前端可消费
- 数据库是否已经覆盖 MVP 必需事实对象
- Hono 是否承担了清晰 API 边界，而不是侵入业务内核
- 支付与 entitlement 是否成功解耦
- 是否仍然保持“同步轻、异步重”的技术边界

## Working Direction

下一步如果继续细化，建议直接进入：

- 核心数据库 schema 设计
- 核心 API contract 设计
- 超级聊天页的 renderer contract 设计

这三部分完成后，就可以进入真正的实现与评审循环。
