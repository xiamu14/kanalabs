# Super Assistant Build 06: Bootstrap And First Coding Batch

## Scope

本文件定义第一阶段可以立即开始的首批编码范围、依赖安装顺序、目录初始化和明确暂缓实现的内容。

目标是让开发在当前文档收敛程度下，先启动无歧义部分，而不提前进入高争议业务实现。

## Current Readiness Judgment

基于当前文档状态，可以立即开始的部分是：

- 仓库基础依赖安装
- 目录结构初始化
- Better Auth 接入骨架
- Drizzle schema 骨架
- Hono API 空壳
- SSE 协议空壳
- 前端 store / types / renderer registry 骨架

当前仍不建议直接进入的部分是：

- 完整 chat orchestration 实现
- 完整 thread lifecycle 写库逻辑
- 完整 video search / continue / watch 业务链路
- 复杂主动服务调度

## Goal Of This Batch

这一批编码的目标不是交付完整业务，而是搭出：

- 可以承载后续业务的仓库骨架
- 被文档冻结的目录边界
- 被文档冻结的类型边界
- 可通过编译的基础结构

一句话概括：

先把架子搭稳，再把高不确定业务挂进去。

## Batch 1 Deliverables

第一批编码完成后，应至少具备：

- 项目依赖已安装
- `src/db` 存在并可初始化
- `src/server/hono` 存在并可接请求
- `src/server/ai` 存在 provider/model/orchestrator 骨架
- `src/server/capabilities` 存在 registry 和空 capability 文件
- `src/app/chat` 存在前端 state/types/renderers 骨架
- `src/routes` 中核心 API route 文件已建立
- TypeScript 编译通过

## Required Dependency Installation

第一批编码应补充以下依赖：

```json
{
  "dependencies": {
    "@ai-sdk/openai": "^1.3.0",
    "@base-ui-components/react": "^1.0.0-beta.4",
    "ai": "^4.3.0",
    "better-auth": "^1.1.0",
    "dotenv": "^16.4.7",
    "drizzle-orm": "^0.39.0",
    "hono": "^4.7.0",
    "postgres": "^3.4.5",
    "zod": "^3.24.2"
  },
  "devDependencies": {
    "drizzle-kit": "^0.30.0"
  }
}
```

说明：

- 版本号后续可统一调整
- 第一批不安装与 Motia、WebSocket、复杂任务队列相关的依赖
- 第一批必须创建 `.agent.md` 和 `src/env.ts`
- 所有 server-side 配置必须通过 `src/env.ts` 的 zod 校验导出访问

## Required Directory Initialization

第一批编码必须先创建以下目录：

```text
.agent.md

src/
  env.ts
  app/
    chat/
      types.ts
      state/
      hooks/
      renderers/
  db/
    client.ts
    schema/
  server/
    hono/
      app.ts
      routes/
      middleware/
    ai/
    capabilities/
    domain/
      video/
      threads/
      outcomes/
      memory/
      entitlements/
    media-proxy/
      sources/
  routes/
```

## Required Files In Batch 1

第一批应至少创建这些文件：

```text
.agent.md

src/env.ts
src/db/client.ts
src/db/schema/auth.ts
src/db/schema/user-profiles.ts
src/db/schema/threads.ts
src/db/schema/thread-messages.ts
src/db/schema/outcomes.ts
src/db/schema/outcome-actions.ts
src/db/schema/video-continue-sessions.ts
src/db/schema/video-watch-subscriptions.ts
src/db/schema/memory-summaries.ts
src/db/schema/entitlements.ts
src/db/schema/billing-events.ts
src/db/schema/enums.ts

src/server/hono/app.ts
src/server/hono/middleware/auth.ts
src/server/hono/routes/chat-stream.ts
src/server/hono/routes/threads-index.ts
src/server/hono/routes/thread-detail.ts
src/server/hono/routes/thread-snooze.ts
src/server/hono/routes/action-execute.ts
src/server/hono/routes/watch-create.ts
src/server/hono/routes/session-me.ts
src/server/hono/routes/webhook-polar.ts

src/server/ai/provider.ts
src/server/ai/models.ts
src/server/ai/orchestrator.ts
src/server/ai/prompts.ts
src/server/ai/schemas.ts

src/server/capabilities/types.ts
src/server/capabilities/registry.ts
src/server/capabilities/video-search.ts
src/server/capabilities/video-resolve-playback.ts
src/server/capabilities/video-create-watch.ts
src/server/capabilities/video-load-continue.ts

src/app/chat/types.ts
src/app/chat/state/chat-surface-store.ts
src/app/chat/state/reducers.ts
src/app/chat/state/selectors.ts
src/app/chat/hooks/use-chat-stream.ts
src/app/chat/renderers/registry.tsx

src/routes/api.chat.stream.ts
src/routes/api.threads.index.ts
src/routes/api.threads.$threadId.ts
src/routes/api.threads.$threadId.snooze.ts
src/routes/api.actions.$actionId.ts
src/routes/api.watch.index.ts
src/routes/api.me.session.ts
src/routes/api.webhooks.polar.ts
```

## Explicitly Allowed Implementations In Batch 1

第一批允许真实编码的内容：

### 1. Better Auth Bootstrap

- 初始化 auth config
- 建立 auth schema
- 打通最小 session 获取

### 2. Drizzle Bootstrap

- 建立 db client
- 建立基础 schema 文件
- 跑通 migration generation

### 3. Hono Bootstrap

- 建立 Hono app
- 建立 auth middleware 骨架
- 建立所有 route handler 空壳

### 4. Frontend State Bootstrap

- 建立 `ThreadView / OutcomeView / OutcomeActionView`
- 建立 `ChatSurfaceState`
- 建立 reducer / selector 骨架

### 5. Renderer Registry Bootstrap

- 建立 registry
- 为所有结果类型提供占位 renderer

### 6. AI Provider Bootstrap

- 建立兼容 OpenAI API 协议的 provider adapter
- 建立 model config 文件
- 建立 orchestration schema 骨架

## Explicitly Deferred In Batch 1

第一批明确暂缓：

### 1. Real Video Search

- 先不做完整站点搜索
- `video-search` capability 可以先返回 mock / curated 结果

### 2. Real Proxy Migration

- 先只创建 `src/server/media-proxy/` 目录和占位文件
- 真正将当前仓库 `VideoProxy/` 子目录中的 proxy 代码内化进主应用，作为第二批工作

### 3. Real Continue Watching Logic

- 先建 schema 和 service 空壳
- 暂不实现真实播放位置写入

### 4. Real Watch Scheduler

- 先建表和 job 文件
- 暂不实现真实轮询

### 5. Real AI Orchestration

- 先实现 schema 和最小 stub
- 不在第一批接入完整 LLM 推理闭环

## Batch 1 Coding Order

建议开发顺序固定如下：

1. 安装依赖
2. 初始化 `db/client.ts` 与 Drizzle 配置
3. 创建 schema 文件和 enums
4. 接入 Better Auth
5. 建立 Hono app 和 API route 空壳
6. 建立前端 types / state / reducer
7. 建立 renderer registry 和占位 renderer
8. 建立 AI provider / model / orchestration skeleton
9. 建立 capability registry 和空 capability
10. 确保项目可编译、路由可访问、schema 可生成

## Required Output Of Batch 1

第一批完成后，至少应满足这些检查项：

- `npm run build` 或等价构建命令可通过
- schema 文件完整存在
- API route 文件完整存在
- 前端 state/types 完整存在
- capability registry 可注册并列出 capability
- AI provider 可初始化但不一定调用真实模型
- Better Auth session 接口可返回最小信息

## Batch 1 Success Definition

第一批成功不看业务闭环，而看基础约束是否已经落地：

- 目录是否稳定
- 类型是否稳定
- 表是否稳定
- API 壳是否稳定
- 前端消费协议是否稳定

如果这些都稳定，第二批才进入真实业务实现。

## Recommended Batch 2

第二批建议进入：

- 迁移旧 proxy/source adapter 代码到当前仓库
- 实现 `video.resolve-playback`
- 打通 `video.playback` outcome
- 打通最小 `video.options -> video.playback` 链路

## Review Checklist

提交第一批代码评审时，应重点检查：

- 目录结构是否与 build 文档一致
- 是否提前写入了高争议业务逻辑
- Better Auth 和业务 user boundary 是否清晰
- schema 是否已经覆盖 MVP 必需对象
- front-end state 是否围绕 thread/outcome/action
- capability id 是否已经统一为 kebab-case dot namespace
- route/file layout 是否与文档完全一致

## Next Build Document

下一份建议继续写：

- `index-ai-build-07.md`

主题建议为：

- 第二批实现：旧 proxy 能力迁移与最小播放闭环

## Related Build Documents

- [index-ai-build-07.md](/Users/ben/Documents/workspace/project/kanalabs/docs/index-ai-build-07.md)
  第二批实现：旧 proxy 能力迁移与最小播放闭环。
