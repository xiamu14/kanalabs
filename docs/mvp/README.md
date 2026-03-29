# MVP 架构与目录方案

## 背景

当前实现已经同时承担了 agent orchestration、业务后端、持久化、播放器编排和产品 UI，多条主线交织在一起，导致 MVP 交付过重、推进缓慢。

现阶段的目标不是先完成最终上线架构，而是尽快验证两件事：

1. AI agent 能否稳定完成核心任务，并形成有价值的结构化结果。
2. 产品层的 chat manager、GUI renderer、多媒体播放和动作交互是否成立。

因此，当前阶段采用：

- 客户端壳：`Tauri`
- 本地 agent：`Claude Code CLI`
- 长期目标 runtime：类似 `openClaw` 的底层设计
- 长期交付形态：`Web UI + Server`

这里的关键原则是：

- `Tauri + Claude Code` 只是当前 MVP 验证方案
- `Web + Server + openClaw` 才是长期演进方向
- 真正需要长期复用和持续迭代的是中间的产品内核，而不是当前的壳或 runner

## 总体策略

采用单一产品内核、双壳、双 runner 的设计：

- 单一产品内核：统一的 UI、协议、应用服务、数据模型
- 双壳：`desktop-tauri` 与 `web`
- 双 runner：`claude-code-runner` 与 `openclaw-runner`

这意味着：

- 现在可以用 `Tauri + Claude Code` 快速验证能力和产品设计
- 未来可以切换到 `Web + Server + openClaw`
- UI 和产品模型不应直接耦合到某个壳或某个 agent

## 当前工程策略

当前阶段采用改进版方案 B：

- `packages/*` 只是仓内源码模块边界
- 不把 `packages/*` 视为独立发布单元
- 不做 monorepo workspaces
- 不做 soft link
- 暂不引入 npm library 发布链路
- 最终 bundling 只发生在 `apps/*`

这样做的原因：

- 避免 `react`、`react-dom`、`HeroUI` 等宿主依赖被重复打包
- 避免为了多 workspace 提前发明一套分发和依赖治理系统
- 优先把 MVP、UI 和双壳架构跑通

当前阶段的边界原则：

1. `apps/*` 是运行宿主，负责 bundling、路由、shell 能力和 app 入口。
2. `packages/*` 是源码层模块边界，负责产品内核与共享 UI。
3. `packages/ui` 是页面级与业务级 UI，不是通用 design system package。
4. 当前不解决独立 package distribution，只解决清晰分层和可复用源码。

当前阶段的前端工程约束：

1. `react`、`react-dom`、`HeroUI` 由 host app 提供，`packages/ui` 不单独安装。
2. `apps/web` 通过别名把这些宿主依赖统一解析到自己的 `node_modules`。
3. `Tailwind CSS v4` 需要显式扫描 `packages/ui/src` 这类仓内共享源码目录。
4. `HeroUI beta` 相关包必须锁定到同一精确版本，不使用漂移的 `beta` tag。

## 长期演进策略

长期不建议永远停留在仓内源码模块模式，而是分层推进：

- `protocol` 最先标准库化
- `core` 第二批标准库化
- `ui` 最后再考虑是否独立分发

原因：

- `protocol` 依赖最少、边界最稳定，最适合先独立
- `core` 可以在保持轻量的前提下逐步脱离宿主
- `ui` 与 `react`、`HeroUI`、宿主体验耦合最强，适合晚一点再处理

长期宿主依赖策略：

- `react`
- `react-dom`
- `HeroUI`

由 `apps/web`、`apps/desktop-tauri` 这类 host app 提供，而不是由共享模块重复携带。

## 分层治理建议

| 层 | 当前阶段 | 长期方向 |
|---|---|---|
| `packages/protocol` | 仓内源码模块 | 最先独立为标准库 |
| `packages/core` | 仓内源码模块 | 第二批独立为标准库 |
| `packages/ui` | 仓内源码模块，直接服务 `web/desktop` | 最后再评估独立分发 |
| `apps/web` | Web 宿主与 bundling 入口 | 持续作为 host app |
| `apps/desktop-tauri` | 桌面宿主与 bundling 入口 | 持续作为 host app |

## 目录规划

建议按统一架构边界进行目录拆分，但不采用传统 monorepo/workspaces 依赖管理。

这里的 `apps/` 和 `packages/` 只是当前阶段的逻辑分层与未来拆分目标，不代表最终会长期保留在同一个 package-manager workspace 中。

长期目标是：

- `desktop-tauri`
- `web`
- `server`
- `protocol / core / ui / runner`

根据演进节奏拆成独立 repo 或独立 workspace，分别维护依赖和版本。

当前阶段可先在同一代码树下保持边界清晰：

```text
apps/
  desktop-tauri/
  web/
  server/

packages/
  ui/
  core/
  protocol/
  storage/
  player/
  toolkits/
  runner-claude-code/
  runner-openclaw/
```

补充约束：

- `apps/*` 和 `packages/*` 各自维护自己的配置文件
- 不依赖根级统一 TypeScript 基座或 package workspace
- 每个 `package` 都应视为未来可以单独抽出的模块

各目录职责如下：

### `apps/desktop-tauri`

桌面端壳。只负责：

- Tauri command 和 bridge
- 本地进程管理
- 本地文件访问
- 系统能力调用
- 窗口与桌面交互

不负责：

- 产品业务编排
- UI 业务逻辑
- 长期 server 逻辑

### `apps/web`

Web 壳。只负责：

- 浏览器入口
- 路由和页面装配
- `TanStack Router` 管理
- 登录态接入
- 连接远端 server

当前实现约束：

- `apps/web` 是当前唯一的 Web bundling 宿主
- `packages/ui` 通过源码别名被直接消费
- 宿主依赖解析、Tailwind 扫描范围和 HeroUI 版本对齐都由 `apps/web` 负责

### `apps/server`

未来正式线上后端。负责：

- 远端 agent runtime
- 持久化与同步
- 多端访问
- 鉴权与账号体系
- 后台任务和调度

当前 MVP 阶段不作为主线，不应继续扩展为重型平台。

### `packages/ui`

产品 UI 层，长期资产。负责：

- 页面级场景 UI
- 业务级组件
- Chat manager
- Thread list
- Message timeline
- Structured outcome renderers
- Action surfaces
- Player panel UI

注意：

- UI 层需要重新设计和实现
- 新 UI 统一基于 `HeroUI V3`
- UI 不直接依赖 `Tauri` 或 `Claude Code`
- UI 不持有路由主权，`TanStack Router` 仍归 `apps/web`
- UI 当前按仓内源码模块使用，不单独安装 `react`、`react-dom`、`HeroUI`

当前开发注意事项：

- 如果 `packages/ui` 被单独安装过依赖，容易触发重复 React 和 `Invalid hook call`
- `packages/ui` 中的 Tailwind utility class 只有在 host app 显式纳入扫描时才会生效
- `HeroUI` 相关问题优先检查 `@heroui/react` 与 `@heroui/styles` 是否精确同版本

### `packages/core`

应用服务层，负责统一产品动作：

- `sendMessage`
- `executeAction`
- `listThreads`
- `loadThread`
- `openPlayback`

这一层连接 UI、runner、storage、toolkits，但不关心运行壳是桌面还是 Web。

### `packages/protocol`

协议与数据模型层，是当前最重要的长期资产。负责定义：

- `Thread`
- `Message`
- `Outcome`
- `Action`
- `Playback`
- `AgentEvent`
- `ToolCall`

要求：

- UI 只依赖这一层的 schema 和 types
- runner 输出也必须映射到这一层
- 后续切换到 `openClaw` 和 server 时，优先复用这一层

### `packages/storage`

存储抽象层。负责定义存储接口，并提供不同实现：

- 本地实现：供 `desktop-tauri` MVP 使用
- 远端实现：供未来 `web + server` 使用

MVP 阶段建议优先本地存储，不引入重型服务端依赖。

### `packages/player`

播放器能力层，负责：

- 统一播放数据结构
- 播放控制接口
- 多媒体展示组件

### `packages/toolkits`

产品定义的工具和动作协议。用于承载：

- 搜索
- 播放
- 继续观看
- 信息展示

注意，这里定义的是产品能力，不是某个特定 agent 的私有能力。

### `packages/runner-claude-code`

当前 MVP 使用的本地 runner 适配器。职责：

- 调起 `Claude Code CLI`
- 消费其输出
- 转换为统一 `AgentEvent`

### `packages/runner-openclaw`

未来正式 runtime 的 runner 适配器。职责：

- 对接 `openClaw`
- 继续输出相同的统一 `AgentEvent`

## 统一接口边界

为了避免 UI 直接耦合到具体实现，必须定义稳定接口。

### `AgentRunner`

```ts
export interface AgentRunner {
  run(input: RunInput): AsyncIterable<AgentEvent>;
  cancel(runId: string): Promise<void>;
}
```

### `AppClient`

```ts
export interface AppClient {
  listThreads(): Promise<ThreadSummary[]>;
  loadThread(threadId: string): Promise<ThreadDetail>;
  sendMessage(input: SendMessageInput): AsyncIterable<AgentEvent>;
  executeAction(input: ExecuteActionInput): Promise<ActionResult>;
}
```

### `AppStorage`

```ts
export interface AppStorage {
  saveThread(detail: ThreadDetail): Promise<void>;
  loadThread(threadId: string): Promise<ThreadDetail | null>;
  listThreads(): Promise<ThreadSummary[]>;
}
```

## 最小事件协议

第一版事件协议保持克制，避免提前引入复杂工作流：

```ts
type AgentEvent =
  | { type: 'message.start'; messageId: string }
  | { type: 'message.delta'; messageId: string; delta: string }
  | { type: 'message.end'; messageId: string }
  | { type: 'outcome.upsert'; outcome: Outcome }
  | { type: 'action.upsert'; action: Action }
  | { type: 'thread.update'; thread: ThreadSummary }
  | { type: 'player.open'; playback: PlaybackPayload }
  | { type: 'error'; message: string }
  | { type: 'done' }
```

第一版建议支持的 `Outcome.type`：

- `system.message`
- `video.options`
- `video.playback`
- `video.continue`
- `info.card`

## UI 设计与组件策略

当前 UI 不建议在现有界面上继续增量修补，而是基于新架构重新建设。

UI 层策略如下：

- 使用 `HeroUI V3` 作为成熟 UI library
- 在 `HeroUI V3` 之上建立产品自己的 design tokens 和业务组件
- 优先抽象 chat、thread、outcome、action、player 的业务组件
- 避免 UI 直接依赖后端 route 格式或 CLI 输出文本

建议的 UI 结构：

```text
packages/ui/
  components/
    thread-list/
    chat-composer/
    message-timeline/
    outcome-card/
    action-bar/
    player-panel/
  screens/
    chat-workspace/
  theme/
    tokens.ts
    provider.tsx
```

说明：

- `HeroUI V3` 负责通用组件基座
- `packages/ui` 负责产品级封装
- 不把 HeroUI 的使用细节散落到各壳层

## MVP 范围

当前阶段只验证最小闭环。

### 要做

- 基于 `Tauri` 的桌面客户端壳
- 基于 `Claude Code CLI` 的本地 agent runner
- 本地会话与线程存储
- 聊天发送与事件流渲染
- 结构化结果展示
- 多媒体播放和关键动作交互
- 基于 `HeroUI V3` 重建 UI

### 暂不做

- 完整 Web 正式版
- 完整线上 server
- 复杂账号体系
- 后台 job 和订阅调度
- 重型 memory system
- 当前后端工作流的继续扩展

## 与现有代码的关系

当前仓库中的内容需要按“长期资产”和“阶段性实现”区分。

### 可迁移资产

- 聊天产品形态
- thread / message / outcome / action 数据模型思路
- 播放器与多媒体交互思路

### 需要冻结的部分

- 当前 `Hono + route + SSE + Drizzle workflow` 形态
- 当前以服务端为中心的 orchestrator 扩展
- watch job、订阅唤醒、重型 capability registry 的继续投入

原则：

- 不再继续把现有后端实现扩展成完整平台
- 优先抽协议、抽 UI、抽应用服务

## 分阶段推进

### Phase 1

- 抽出 `packages/protocol`
- 抽出 `packages/core`
- 设计新的 `packages/ui`

### Phase 2

- 建立 `apps/desktop-tauri`
- 接入 `runner-claude-code`
- 使用本地存储完成最小闭环

### Phase 3

- 用 MVP 验证产品交互与能力边界
- 固化事件协议和产品模型

### Phase 4

- 逐步补 `apps/web`
- 逐步补 `apps/server`
- 接入 `runner-openclaw`

## 当前决策结论

当前阶段的正式方向为：

- 使用 `Tauri + Claude Code CLI` 快速验证 MVP
- UI 层重新实现，统一使用 `HeroUI V3`
- 长期保留和持续迭代的核心为：`UI + Protocol + Core Service`
- 未来正式上线以 `Web + Server + openClaw` 为主线演进

后续所有架构和代码调整，均应优先服务于这个方向。
