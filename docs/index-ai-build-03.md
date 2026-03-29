# Super Assistant Build 03: AI Orchestration And Capability Registry

## Scope

本文件定义第一阶段视频服务 MVP 的 AI 编排合同与 capability registry 设计。

目标是让开发与评审能够明确：

- AI 层到底负责什么
- AI 层绝对不负责什么
- 如何接入兼容 OpenAI API 协议的 LLM 服务
- capability 如何注册、调用、返回
- 同步编排与异步任务的边界

本文件不展开：

- 数据库 schema
- 基础 API route 定义
- 前端组件实现

## Fixed Assumptions

本文件建立在以下前提之上：

- 使用 `ai` 作为模型交互层
- LLM 提供方使用兼容 OpenAI API 协议的接口
- 允许使用 `OpenRouter` 或其他兼容服务
- 主 API 层为 `Hono`
- chat 主链路通过 `SSE` 输出

## Orchestration Thesis

第一阶段 AI 编排层的职责不是“做系统大脑并接管所有事情”，而是：

- 把自然语言输入理解成视频服务意图
- 选择少量 capability 调用
- 生成结构化结果对象草案
- 生成面向用户的文本说明

一句话概括：

AI 层负责理解与编排，不负责成为系统事实真相源、授权系统、播放器控制器或数据库写入入口。

## Principle Of Separation

第一阶段必须严格区分四层：

- `LLM Provider Layer`
- `AI Orchestration Layer`
- `Capability Layer`
- `Domain Persistence Layer`

说明：

- provider 层只管模型接入
- orchestration 层只管理解和选择
- capability 层只管具体执行
- persistence 层只管事实写入

如果这四层边界混掉，后续系统会迅速变成 prompt 驱动的不可维护结构。

## Supported LLM Provider Model

第一阶段 LLM 接入要求如下：

- 必须兼容 OpenAI API 协议
- 必须支持 chat/completions 或 responses 风格接口
- 必须支持 streaming
- 必须支持较稳定的 structured output 能力

允许的提供方包括但不限于：

- OpenAI
- OpenRouter
- 与 OpenAI API 协议兼容的自托管或第三方网关

系统上层不应直接感知提供方名称，而应统一通过内部 model adapter 访问。

## Provider Configuration

推荐环境变量 key：

```env
LLM_BASE_URL=https://openrouter.ai/api/v1
LLM_API_KEY=...
LLM_MODEL=google/gemini-2.5-flash-preview
LLM_SMALL_MODEL=openai/gpt-4.1-mini
```

说明：

- `LLM_BASE_URL` 必须可替换
- `LLM_MODEL` 与 `LLM_SMALL_MODEL` 分离，便于后续轻重任务分流
- agent 不应直接打开任何 `.env` 文件读取这些值
- 代码只应通过 `src/env.ts` 访问这些配置

## Env Validation Rule

第一阶段必须新增统一 env 模块：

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

规则：

- 只允许 `src/env.ts` 访问 `process.env`
- 运行时校验失败必须在启动阶段直接中止
- 错误信息只允许列出缺失 key，不允许输出任何 secret value

## Provider Adapter Rule

第一阶段必须封装统一 provider adapter，不允许业务层直接散落写：

- provider name
- model id
- base URL
- headers

建议目录：

```text
src/server/ai/
  provider.ts
  models.ts
  orchestrator.ts
  prompts.ts
  schemas.ts
```

## Minimal Provider Adapter

以下代码骨架是第一阶段推荐方向：

```ts
// src/server/ai/provider.ts
import { createOpenAI } from '@ai-sdk/openai'
import { env } from '../../env'

export const llmProvider = createOpenAI({
  baseURL: env.LLM_BASE_URL,
  apiKey: env.LLM_API_KEY,
})
```

```ts
// src/server/ai/models.ts
import { env } from '../../env'
import { llmProvider } from './provider'

export const models = {
  primary: llmProvider(env.LLM_MODEL),
  small: llmProvider(env.LLM_SMALL_MODEL),
}
```

说明：

- 这里不把 OpenRouter 写死到业务层
- 任何兼容 OpenAI API 的 provider 都可以替换

## AI Responsibilities In MVP

第一阶段 AI 层只负责以下事情：

- 识别视频类意图
- 判断是新线程还是延续线程
- 判断应生成哪类 outcome
- 判断是否需要调用 capability
- 生成用户可见文本
- 生成结构化 outcome 草案

AI 层不负责：

- 写数据库
- 执行动作
- 控制播放器
- 校验授权
- 发起后台调度
- 直接发 SSE 原始事件

这些都必须交给应用层。

## Capability Registry Goal

capability registry 的存在目的，是让 AI 只能在白名单能力内编排，而不是自由“想做什么就做什么”。

第一阶段 capability registry 必须满足：

- 能注册固定 capability
- 每个 capability 有稳定 id
- 每个 capability 有固定输入校验
- 每个 capability 有固定输出校验
- 每个 capability 有明确副作用边界

## MVP Capability Set

第一阶段只允许注册以下 capability：

- `video.search`
- `video.resolve-playback`
- `video.create-watch`
- `video.load-continue`

补充规则：

- `thread.snooze` 不属于 capability registry
- `thread.snooze` 只通过 thread-level endpoint 执行

明确不允许第一阶段引入：

- 通用 web search
- 通用 browser agent
- 数据库自由查询 capability
- 文件系统自由写入 capability
- 多步骤 agent self-planning capability

## Capability Contract

第一阶段每个 capability 必须具备以下合同：

- `id`
- `description`
- `inputSchema`
- `outputSchema`
- `execute`

推荐接口：

```ts
import type { z } from 'zod'

export type CapabilityDef<TInput, TOutput> = {
  id: string
  description: string
  inputSchema: z.ZodType<TInput>
  outputSchema: z.ZodType<TOutput>
  execute: (input: TInput, ctx: CapabilityContext) => Promise<TOutput>
}

export type CapabilityContext = {
  userId: string
  threadId: string | null
}
```

## Registry Skeleton

```ts
// src/server/capabilities/registry.ts
import type { CapabilityDef } from './types'

const registry = new Map<string, CapabilityDef<unknown, unknown>>()

export function registerCapability(def: CapabilityDef<unknown, unknown>) {
  registry.set(def.id, def)
}

export function getCapability(id: string) {
  return registry.get(id)
}

export function listCapabilities() {
  return Array.from(registry.values())
}
```

## Capability Execution Rules

每次 capability 执行都必须满足：

- 由应用层传入 `userId`
- 如有 `threadId` 则必须绑定
- 输入必须先经 `zod` 校验
- 输出必须再经 `zod` 校验
- capability 返回业务结果，不返回 UI 组件

如果 capability 需要写数据库，应由 capability 内部调用 domain service，而不是直接拼 SQL。

## Suggested Capability Outputs

### `video.search`

输出应是规范化候选，而不是原始 provider response。

例如：

```json
{
  "items": [
    {
      "videoKey": "video_1",
      "title": "某剧 第 3 集",
      "sourceId": "anime1",
      "summary": "可直接播放",
      "posterUrl": null
    }
  ]
}
```

### `video.resolve-playback`

输出应是可构造 `video.playback` outcome 的最小结构。

例如：

```json
{
  "videoKey": "video_1",
  "title": "某剧 第 3 集",
  "playbackUrl": "/api/proxy/anime1?...",
  "sourceId": "anime1"
}
```

### `video.create-watch`

输出应是 watch relation 的标准化结果。

### `video.load-continue`

输出应是 continue watching 的标准化结果。

## Orchestration Input Contract

AI 编排层输入建议固定为：

```ts
export type ChatOrchestrationInput = {
  userId: string
  threadId: string | null
  message: string
  threadSummary: {
    id: string
    title: string
    status: string
  } | null
  recentMessages: Array<{
    role: 'user' | 'assistant' | 'system'
    content: string
  }>
  memorySummaries: Array<{
    kind: string
    key: string
    summary: string
  }>
}
```

约束：

- 只给最近必要上下文
- 不把整库历史全塞给模型
- memory 只传摘要，不传原始日志

## Orchestration Output Contract

第一阶段 AI 编排层输出建议收敛为：

```ts
export type ChatOrchestrationOutput = {
  assistantMessage: string
  capabilityCalls: Array<{
    id: string
    input: unknown
  }>
  outcomeDrafts: Array<{
    type: string
    state: 'inform' | 'suggest' | 'prepare' | 'execute' | 'confirm'
    title: string
    summary?: string
    reason?: string
    payload: unknown
    persistence: 'immediate' | 'short_lived' | 'ongoing'
  }>
}
```

规则：

- AI 输出的是 draft，不是最终持久化对象
- 最终对象 id、线程绑定、动作生成由应用层完成

## Recommended Orchestration Flow

第一阶段推荐固定以下同步流程：

1. 认证用户
2. 读取线程上下文
3. 读取轻量 memory summaries
4. 调用 AI 生成 `assistantMessage + capabilityCalls + outcomeDrafts`
5. 按顺序执行 capability calls
6. 将 capability 结果融合为最终 outcomes
7. 写入 thread / messages / outcomes / actions
8. 通过 SSE 输出

这个流程中，AI 只参与第 4 步。

## Minimal Orchestrator Skeleton

```ts
// src/server/ai/orchestrator.ts
import { generateObject } from 'ai'
import { z } from 'zod'
import { models } from './models'

const orchestrationSchema = z.object({
  assistantMessage: z.string(),
  capabilityCalls: z.array(
    z.object({
      id: z.string(),
      input: z.unknown(),
    }),
  ),
  outcomeDrafts: z.array(
    z.object({
      type: z.string(),
      state: z.enum(['inform', 'suggest', 'prepare', 'execute', 'confirm']),
      title: z.string(),
      summary: z.string().optional(),
      reason: z.string().optional(),
      payload: z.unknown(),
      persistence: z.enum(['immediate', 'short_lived', 'ongoing']),
    }),
  ),
})

export async function orchestrate(input: {
  systemPrompt: string
  userPrompt: string
}) {
  return generateObject({
    model: models.primary,
    schema: orchestrationSchema,
    system: input.systemPrompt,
    prompt: input.userPrompt,
  })
}
```

说明：

- 这是第一阶段更推荐的方向：结构化输出优先
- 文本 streaming 可以由外层在 assistant message 上实现

## Prompt Design Rule

Prompt 必须围绕业务目标，而不是通用聊天人格。

第一阶段 system prompt 必须明确：

- 你是视频服务助手的编排层
- 你只能使用给定 capability
- 你必须输出结构化结果
- 你不能假装已经播放、订阅、保存，除非 capability 已返回对应结果
- 你必须尽量生成适合超级聊天页消费的 outcome

第一阶段不应让模型自由决定系统架构。

## Sync Vs Async Boundary

### Synchronous Path

允许：

- 轻量视频搜索
- 轻量播放解析
- 继续观看加载
- 开启 watch

### Asynchronous Path

后续再放入：

- 周期性更新检测
- 每日推荐生成
- 重型多源搜索
- 大规模个性化整理

第一阶段异步任务不应进入主 chat request 路径。

## Failure Handling Rules

capability 失败时，AI 层不得重新编造成功结果。

应用层应：

- 记录失败
- 输出明确的 `system.message` 或 `video.options` 失败提示
- 保持线程状态可继续

禁止：

- 模型臆造已播放
- 模型臆造已订阅
- 模型臆造数据库写入成功

## Provider Switching Rule

后续如需切换：

- OpenAI
- OpenRouter
- 其他兼容 OpenAI API 的 provider

必须做到：

- 不改 capability contract
- 不改 outcome contract
- 不改 API contract
- 不改前端 renderer contract

因此，provider 变化只能发生在 `provider.ts` / `models.ts` 层。

## Review Checklist

提交评审时，应重点检查：

- 是否已真正隔离 provider 与业务内核
- capability registry 是否足够小且边界清晰
- AI 输出是否已经结构化，而不是自由文本拼业务
- capability 输入输出是否都经过 schema 校验
- 同步链路是否仍然轻量
- 是否杜绝了模型直接写数据库和直接控制 UI

## Next Build Document

下一份建议继续写：

- `index-ai-build-04.md`

主题建议为：

- 前端 renderer contract 与超级聊天页状态组织

## Related Build Documents

- [index-ai-build-04.md](/Users/ben/Documents/workspace/project/kanalabs/docs/index-ai-build-04.md)
  前端 renderer contract 与超级聊天页状态组织。
