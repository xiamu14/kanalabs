# Super Assistant Build 02: API Contract And SSE Protocol

## Scope

本文件定义第一阶段视频服务 MVP 的核心 API contract 与 SSE 事件协议。

目标是让前后端开发、AI 编排层开发和评审都能对以下内容有统一约束：

- 哪些 API 必须存在
- 哪些请求和响应必须稳定
- SSE 事件如何命名和消费
- 线程、结果对象、动作如何通过 API 串起来
- `better-auth` 在 API 鉴权中如何落位

本文件不展开：

- 数据库 schema 细节
- 前端组件实现
- 模型 prompt 细节

## Fixed Assumptions

本文件建立在以下前提之上：

- 使用 `better-auth` 做登录与 session
- 使用 `TanStack Start` 暴露 Web routes
- 使用 `Hono` 作为主 API 层
- 使用 `SSE` 作为 chat stream 协议
- 使用 `AI SDK` 作为模型编排层

## API Design Principles

第一阶段 API 设计必须遵守以下约束：

- chat 主入口只有一个
- API contract 面向 `thread / outcome / action`
- 前端不直接消费模型 provider 原始响应
- SSE 事件名必须固定
- 所有写操作都必须处于已认证用户上下文内
- 所有 action 执行必须可追溯到线程和 outcome

## Authentication Model

第一阶段所有业务 API 默认要求登录。

认证方式：

- 使用 `better-auth` session
- 服务端从 request 中解析当前 user
- route handler 不自行手写用户解析逻辑，统一经过 auth helper

允许匿名访问的接口在 MVP 阶段只有：

- 无

说明：

- 第一阶段不做匿名聊天
- 这样可以避免 thread、continue、watch、memory 的归属问题

## API Surface

第一阶段只暴露以下 API：

- `POST /api/chat/stream`
- `GET /api/threads`
- `GET /api/threads/:threadId`
- `POST /api/actions/:actionId`
- `POST /api/watch`
- `POST /api/threads/:threadId/snooze`
- `GET /api/me/session`
- `POST /api/webhooks/polar`

## Endpoint 1: POST /api/chat/stream

### Responsibility

这是第一阶段唯一的聊天主入口。

它负责：

- 接收用户输入
- 判断是否复用现有线程
- 必要时创建新线程
- 触发 AI 编排层
- 通过 SSE 持续返回文本消息、结果对象和动作

### Request Body

```json
{
  "threadId": "optional-thread-id",
  "message": "今晚想看点轻松的",
  "clientContext": {
    "timezone": "Asia/Shanghai",
    "locale": "zh-CN"
  }
}
```

### Request Rules

- `threadId` 可选
- 无 `threadId` 时，服务端可创建新线程
- `message` 必填且去空白后不能为空
- `clientContext` 只作辅助，不是事实真相源

### Response

- `Content-Type: text/event-stream`
- 使用固定 SSE 事件协议

### Behavior Rules

- 如果用户带了 `threadId`，必须校验该线程归属当前用户
- 编排层只返回结构化结果，不直接返回 HTML
- route 层只管 auth、request parsing、SSE response lifecycle

## Endpoint 2: GET /api/threads

### Responsibility

返回当前用户的线程列表，供：

- 最近事项列表
- 快捷继续区
- 线程摘要区

### Query Params

- `status` 可选
- `limit` 可选，默认 `20`

### Example Response

```json
{
  "items": [
    {
      "id": "thread_1",
      "title": "今晚看什么",
      "status": "docked",
      "priority": "secondary",
      "lastActivityAt": "2026-03-22T10:00:00.000Z"
    }
  ]
}
```

### Behavior Rules

- 默认只返回当前用户线程
- 默认按 `lastActivityAt desc`
- 不在这里返回完整 outcome 列表

## Endpoint 3: GET /api/threads/:threadId

### Responsibility

返回单条线程的完整视图。

用于：

- 恢复线程
- 首次打开线程
- 刷新当前线程内容

### Example Response

```json
{
  "thread": {
    "id": "thread_1",
    "title": "今晚看什么",
    "status": "active",
    "priority": "primary"
  },
  "messages": [],
  "outcomes": [],
  "actions": []
}
```

### Behavior Rules

- `messages` 为原始文本消息
- `outcomes` 为结构化结果对象
- `actions` 为 outcome 上的动作集合
- 所有对象都必须归属当前用户

## Endpoint 4: POST /api/actions/:actionId

### Responsibility

执行一个结构化动作。

MVP 阶段动作包括：

- 选候选视频
- 播放视频
- 继续观看
- 开启关注
- 忽略线程

### Request Body

```json
{
  "threadId": "thread_1",
  "input": {}
}
```

### Response Shape

```json
{
  "ok": true,
  "threadId": "thread_1",
  "outcome": {
    "id": "outcome_2",
    "type": "video.playback",
    "state": "prepare",
    "title": "开始播放",
    "summary": "已为你准备好可播放结果。",
    "reason": "你选择了第一个候选项。",
    "payload": {},
    "persistence": "immediate"
  }
}
```

### Behavior Rules

- action 必须归属于当前用户
- action 执行后应写入线程状态变化
- action 若生成新 outcome，应返回标准 outcome 对象
- action 不直接返回 UI 组件

## Endpoint 5: POST /api/watch

### Responsibility

建立一条视频 watch subscription。

说明：

- 该接口主要供 action handler 调用
- 也允许未来设置页直接调用

### Request Body

```json
{
  "threadId": "thread_1",
  "sourceId": "anime1",
  "seriesKey": "series_abc",
  "title": "某剧"
}
```

### Response Shape

```json
{
  "ok": true,
  "watch": {
    "id": "watch_1",
    "status": "active"
  }
}
```

## Endpoint 6: POST /api/threads/:threadId/snooze

### Responsibility

让用户把当前线程移出主舞台，稍后再继续。

### Request Body

```json
{
  "until": "2026-03-22T14:00:00.000Z"
}
```

### Behavior Rules

- 这是线程层动作，不是 outcome action
- MVP 阶段即便未做复杂提醒，也应先保留此接口

## Endpoint 7: GET /api/me/session

### Responsibility

返回当前登录用户的最小 session 信息。

### Example Response

```json
{
  "user": {
    "id": "user_1",
    "email": "user@example.com",
    "name": "Ben"
  },
  "profile": {
    "timezone": "Asia/Shanghai",
    "locale": "zh-CN"
  }
}
```

### Behavior Rules

- 前端启动聊天页时可调用该接口
- 不在这里返回复杂产品状态

## Endpoint 8: POST /api/webhooks/polar

### Responsibility

预留 Web 端支付 provider webhook 接入点。

### MVP Rule

- 可以先只做验签入口和事件写库
- 不要求在第一阶段完成完整 entitlement 消费

## SSE Protocol

第一阶段 SSE 协议必须固定，禁止边开发边随意新增事件名。

### Allowed Event Names

- `message-start`
- `message-delta`
- `message-end`
- `outcome-upsert`
- `action-upsert`
- `thread-state`
- `tool-status`
- `error`
- `done`

## SSE Event Definitions

### 1. `message-start`

用途：

- 表示一条 assistant 文本消息开始输出

示例：

```text
event: message-start
data: {"id":"msg_1","role":"assistant"}
```

### 2. `message-delta`

用途：

- assistant 文本逐段增量输出

示例：

```text
event: message-delta
data: {"id":"msg_1","delta":"我给你找了三个适合今晚看的选项。"}
```

### 3. `message-end`

用途：

- assistant 文本输出结束

示例：

```text
event: message-end
data: {"id":"msg_1"}
```

### 4. `outcome-upsert`

用途：

- 创建或更新一个结构化结果对象

示例：

```text
event: outcome-upsert
data: {"id":"outcome_1","threadId":"thread_1","type":"video.options","state":"suggest","title":"今晚可以看这三个","summary":"我按轻松、时长短、可直接播放筛了三个。","reason":"你想看点轻松的。","payload":{"items":[]},"persistence":"short_lived","isDocked":false}
```

### 5. `action-upsert`

用途：

- 为某个 outcome 输出一个动作

示例：

```text
event: action-upsert
data: {"id":"action_1","threadId":"thread_1","outcomeId":"outcome_1","type":"video.choose-option","label":"选择第一个","requiresConfirmation":false,"status":"available"}
```

### 6. `thread-state`

用途：

- 更新线程状态

示例：

```text
event: thread-state
data: {"threadId":"thread_1","status":"active","priority":"primary","title":"今晚看什么"}
```

### 7. `tool-status`

用途：

- 可选，用于前端显示轻量执行状态

示例：

```text
event: tool-status
data: {"threadId":"thread_1","tool":"video.search","status":"running","message":"正在搜索视频候选"}
```

### 8. `error`

用途：

- 流式过程中出现结构化错误

示例：

```text
event: error
data: {"code":"VIDEO_SEARCH_FAILED","message":"暂时无法找到可播放结果。"}
```

### 9. `done`

用途：

- 表示当前 SSE 事务完成

示例：

```text
event: done
data: {"threadId":"thread_1"}
```

## SSE Consumption Rules

前端必须遵守：

- 只消费固定事件名
- `message-*` 只用于文本流
- `outcome-upsert` 是结果对象唯一来源
- `action-upsert` 是动作唯一来源
- `done` 后本次流结束

后端必须遵守：

- 不输出 provider 原始事件
- 不把 React 组件片段推给前端
- 不在 `message-delta` 中混入结构化结果 JSON

## Hono Route Shape

第一阶段 Hono 层建议拆成：

```text
src/server/hono/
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
```

## Minimal Hono Skeleton

```ts
// src/server/hono/app.ts
import { Hono } from 'hono'
import { chatStreamRoutes } from './routes/chat-stream'
import { threadsIndexRoutes } from './routes/threads-index'
import { threadDetailRoutes } from './routes/thread-detail'
import { threadSnoozeRoutes } from './routes/thread-snooze'
import { actionExecuteRoutes } from './routes/action-execute'
import { watchCreateRoutes } from './routes/watch-create'
import { sessionMeRoutes } from './routes/session-me'
import { webhookPolarRoutes } from './routes/webhook-polar'

export const apiApp = new Hono()

apiApp.route('/chat', chatStreamRoutes)
apiApp.route('/threads', threadsIndexRoutes)
apiApp.route('/threads', threadDetailRoutes)
apiApp.route('/threads', threadSnoozeRoutes)
apiApp.route('/actions', actionExecuteRoutes)
apiApp.route('/watch', watchCreateRoutes)
apiApp.route('/me', sessionMeRoutes)
apiApp.route('/webhooks', webhookPolarRoutes)
```

## better-auth Integration Rule

第一阶段 API 层必须统一通过 auth middleware 获取当前用户。

要求：

- route handler 不直接信任客户端传来的 userId
- 所有 `threadId`、`actionId`、`watch id` 都必须二次校验归属
- chat stream 必须运行在已认证用户上下文中

建议 helper：

```ts
type AuthContext = {
  userId: string
  sessionId: string
}
```

## API Error Shape

所有非 SSE JSON API 统一错误格式：

```json
{
  "ok": false,
  "error": {
    "code": "THREAD_NOT_FOUND",
    "message": "Thread not found."
  }
}
```

所有 JSON 成功结果建议带：

```json
{
  "ok": true
}
```

说明：

- MVP 阶段先保持简单统一
- 不做复杂 GraphQL 风格 envelope

## Client Contract Rules

前端调用 API 时必须遵守：

- 所有线程相关请求都以 `threadId` 为中心
- 播放器不直接依赖 AI 文本
- renderer 只认标准 outcome
- action button 只认标准 action

也就是说，前端不直接和模型交互，只和业务协议交互。

## Non-Goals

本阶段 API 明确不做：

- GraphQL
- WebSocket 双向协议
- provider-specific client protocol
- 通用 plugin RPC
- 多端同步冲突解决协议

## Review Checklist

提交评审时，应重点检查：

- chat 是否只有一个主入口
- SSE 事件是否已经足够稳定
- 前后端是否都围绕 `thread / outcome / action`
- `better-auth` 是否已经成为唯一用户归属来源
- action 执行是否真的可追溯
- API contract 是否足够小，能支撑 MVP 而不过度设计

## Next Build Document

下一份建议继续写：

- `index-ai-build-03.md`

主题建议为：

- AI orchestration contract 与 capability registry 设计

## Related Build Documents

- [index-ai-build-03.md](/Users/ben/Documents/workspace/project/kanalabs/docs/index-ai-build-03.md)
  AI orchestration contract 与 capability registry 设计。
