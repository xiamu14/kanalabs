# Super Assistant Technical Stack Principles

## Principle Scope

在产品层面的统一输入、异构结果、服务线程、主动服务和长期记忆原则已经初步收敛后，下一步需要确定实现这些原则所需的技术框架与实现边界。

本文件关注的是：

- 核心技术选型
- 技术层的职责划分
- AI 与业务内核的边界
- 支付、授权与商业能力的技术位置

本文件不展开到具体编码实现，而是确立后续实现所应遵守的技术约束。

## Technical Thesis

本产品的技术框架应服务于以下目标：

- TypeScript 全栈统一
- Web-first 的超级聊天页体验
- Base UI + Tailwind CSS 驱动的统一 Web UI 体系
- 结果对象驱动的 UI 组织
- 服务线程与持续状态优先
- AI 能力可按需扩展，但不反向定义业务骨架

一句话概括：

技术栈的目标不是堆出一个更强的 AI runtime，而是为线程、结果对象、长期记忆、主动服务和渐进授权提供稳定的全栈承载层。

## Principle 65: TypeScript Is The Primary Product Language

系统应以 TypeScript 作为前后端主语言，优先保证：

- 领域概念在前后端共享
- 结果对象与线程语义在全栈一致
- UI 层、API 层、持久层与 AI 编排层之间的类型边界可对齐

选择 TypeScript 的重点不只是开发效率，而是为了让：

- `thread`
- `outcome`
- `action`
- `memory`
- `delegation`
- `entitlement`

这些核心产品概念在整个系统中拥有一致表达。

## Principle 66: TanStack Start Owns The Web Product Shell

Web 端应以 TanStack Start 作为主产品壳。

它主要承接：

- 超级聊天页
- 线程与结果对象的页面组织
- 停靠区、摘要区、快捷继续区
- 账户、设置、权限、计费等产品页面
- 必要的全栈页面数据装配

选择它的原因不是“更流行”，而是它更适合：

- 显式路由与状态组织
- 面向结果对象的页面控制
- 避免 UI 逻辑被框架黑盒吞没

## Principle 66A: Base UI And Tailwind CSS Own The Web UI Layer

Web UI 层明确采用：

- `@base-ui-components/react`
- `tailwindcss`

职责划分如下：

- `Base UI`
  负责可访问性、交互语义和基础组件 primitive
- `Tailwind CSS`
  负责样式系统、布局系统和结果对象的视觉表达

第一阶段不引入第二套大型 Web 组件库，以避免：

- 设计语言冲突
- renderer contract 被组件库实现细节反向绑架
- 超级聊天页出现不一致的交互模型

## Principle 67: Hono Is The Primary Request/Response API Layer

服务端 Web API 优先以 Hono 作为主 HTTP 层。

Hono 适合承接：

- chat stream API
- thread/outcome/action API
- webhook ingestion
- account/billing API
- capability 调用入口
- 轻量服务编排接口

它应承担的是稳定、清晰、轻量的边界层，而不是复杂 agent workflow 的全部职责。

## Principle 68: Workflow Runtimes Are Secondary To Domain Boundaries

像 Motia 这样的工作流/agent runtime 可以是后续增强层，但不应在第一阶段成为整个系统的主骨架。

原因是：

- 工作流 runtime 更适合复杂异步任务和长链路编排
- 但产品核心骨架必须首先由领域概念定义，而不是由工具运行时定义

因此，优先顺序应是：

- 先定义业务内核
- 再接入异步编排能力

如果后续引入 Motia，它更适合的位置是：

- 长流程 agent
- 定时任务
- 多步后台分析
- 复杂 workflow orchestration

而不是代替主 API 层或主产品边界。

## Principle 69: PostgreSQL Is The Source Of Truth

数据库主存应优先使用 PostgreSQL。

它应作为系统事实真相源，承载：

- 用户与账户关系
- 服务线程
- 结果对象
- 动作历史
- 授权状态
- 长期委托关系
- 计划与监控
- 商业权益
- 计费事件

后续即使引入其他存储，也不应取代 PostgreSQL 的主事实地位。

## Principle 70: Drizzle Owns Persistence Discipline

数据库访问层应使用 Drizzle，以保证：

- TypeScript 领域边界与持久层边界对齐
- 模式演进可控
- 数据结构具备长期可维护性
- 结果对象、线程对象、授权对象等核心概念不会被松散查询逻辑侵蚀

这里选择 Drizzle 的重点，不只是方便，而是为了在系统成长过程中维持建模纪律。

## Principle 71: SSE Is The Primary Chat And Status Stream Protocol

聊天主链路与状态流优先采用 SSE。

SSE 适合承接：

- chat token streaming
- 工具执行进度
- 结果对象逐步产出
- 线程状态更新
- UI 所需的单向流式反馈

选择 SSE 的原则是：

- 优先简单边界
- 优先可调试性
- 优先与聊天式交互模型契合

只有当未来出现明确双向实时协作需求时，再考虑更重的实时协议。

## Principle 72: AI SDK Is The Model Interaction Layer, Not The Product Core

AI chat 层应优先使用 AI SDK 来承接模型交互。

它适合负责：

- 流式输出
- 模型适配
- tool calling
- 结构化输出
- 推理状态与结果编排

但它不应承载产品核心语义。

产品核心始终应由系统自己的领域概念定义，而不是由模型消息协议定义。

换句话说：

- AI SDK 管模型交互
- 业务内核管线程、结果、动作、记忆、委托与权益

## Principle 73: Capabilities Must Plug In Through A Stable Registry

后续扩展的能力，如：

- skills
- memory
- search
- parser
- planner
- monitor

都应通过统一 capability registry 接入，而不是让 agent 直接自由接触全系统。

这样做的目的是：

- 保持能力接入边界稳定
- 控制风险与授权
- 避免“AI 能做任何事”的失控架构
- 让不同能力能够按需启用、按需计费、按需授权

## Principle 74: Memory Is A Product Capability, Not Just LLM Context

memory 不应被实现成“把聊天历史拼回 prompt”这么简单。

在技术架构中，memory 应被视为独立产品能力，服务于：

- 偏好记忆
- 状态记忆
- 长期关系
- 结果反馈

这意味着 memory 不是单纯 AI SDK 附属功能，而是系统业务层的一部分。

## Principle 75: Search Is A Capability Family, Not A Single Tool

search 不应只理解为网页搜索。

在这个系统里，search 应被理解为一组发现能力，包括：

- 外部信息检索
- 内部线程与结果查找
- 监控对象发现
- 媒体/商品/内容候选发现
- 历史事项重访

因此，search 应通过 capability 体系接入，而不是直接耦合到某个 agent prompt 中。

## Principle 76: Keep The Synchronous Path Light, Push Complexity Async

系统中的实时聊天请求链路应优先保持轻量、确定、可控。

同步链路更适合：

- 意图理解
- 结构化结果生成
- 简单工具调用
- 结果对象初次交付

复杂、多步、耗时、可等待的任务应尽量进入异步层，例如：

- 长链路搜索
- 周期性分析
- 线程唤醒任务
- 长期监控
- 高成本 agent 工作流

这条原则是为了避免每次聊天都被拖入重型 agent runtime。

## Principle 77: Agentic Work Belongs Primarily To Async Orchestration

AI agent 在本系统中应主要承担：

- 后台分析
- 多步流程
- 搜索与归纳
- 长期监控策略
- 周期总结
- 复杂工具编排

而不是默认成为每次聊天请求的唯一主处理器。

产品同步体验优先由：

- 线程内核
- capability registry
- 轻量模型编排

共同完成。

agent 应作为增强层，而不是吞噬整个系统的中心。

## Principle 78: Authorization Must Exist At Three Levels

用户授权不应只存在于登录层。

至少应同时存在三层授权：

- `Account-Level Consent`
  用户是否启用某类系统能力。
- `Capability-Level Consent`
  某类能力是否可以访问特定数据或执行特定范围动作。
- `Action-Level Confirmation`
  某次具体动作是否需要明确确认。

这三层结构应和产品层的：

- `Inform`
- `Suggest`
- `Prepare`
- `Execute`

共同工作。

## Principle 79: Payment Providers Are External Channels, Entitlements Are Internal Truth

支付系统不应直接成为产品权限真相源。

Web 端可以优先采用 Polar 作为支付与订阅入口；未来客户端可根据平台规则接入 Stripe 或原生内购通道。

但无论接入何种外部支付方式，产品内部都应始终以自有 entitlement 层作为商业权限真相源。

也就是说：

- 支付平台负责交易与账务入口
- entitlement 层负责系统内部能力与权限状态

## Principle 80: Billing Must Map To Capabilities, Not Just Plans

订阅或付费模型不应只停留在“用户买了哪个 plan”。

真正重要的是，这些商业事件最终映射成了哪些系统能力和限制，例如：

- 可用哪些 AI 能力
- 可开多少监控
- 可用多少长期 memory
- 可开启哪些主动服务
- 可用哪些高成本 agent 能力

也就是说：

- plan 只是商业包装
- entitlement 才是系统权限表达
- capability 才是最终用户体验边界

## Principle 81: Provider-Specific Concepts Must Not Leak Upward

无论是 Polar、Stripe、App Store、Google Play，还是其他支付渠道，它们都不应直接成为上层产品逻辑的核心概念。

上层产品应尽量只认识：

- 订阅状态
- 用户权益
- 配额
- 能力边界
- 计费事件结果

而不是：

- checkout session
- provider receipt
- billing portal object

这能保证未来支付通道可以替换，而产品骨架不被供应商绑定。

## Practical Technical Shape

在当前阶段，推荐的整体技术轮廓应是：

- `TypeScript`
  作为前后端主语言。
- `TanStack Start`
  作为 Web 产品壳。
- `Base UI`
  作为 Web 交互 primitive 层。
- `Tailwind CSS`
  作为 Web 样式系统。
- `Hono`
  作为主 API 与流式接口边界层。
- `PostgreSQL`
  作为主事实存储。
- `Drizzle`
  作为持久层约束工具。
- `SSE`
  作为 chat 与状态流的主协议。
- `AI SDK`
  作为模型交互层。
- `Capability Registry`
  作为扩展技能、记忆、搜索与能力的统一入口。
- `Async Workflow Layer`
  作为复杂 agent 工作流、周期任务和后台分析的承载层。
- `Entitlement Layer`
  作为商业权限真相源。

## Relation To Principle 06

本文件在技术层面承接 [index-ai-principles-06.md](/Users/ben/Documents/workspace/project/kanalabs/docs/index-ai-principles-06.md)，主要补充：

- 主动服务、长期记忆与线程系统需要怎样的后端承载结构
- 为何同步体验应保持轻量而把复杂分析放到异步层
- 支付、授权、能力边界如何与产品人格保持一致

## Working Direction

后续如果继续细化，最自然的方向是：

- 第一阶段 MVP 的技术实现边界与明确不做项
- 核心领域对象在数据库和 API 层的约束原则

## Related Principles

- [index-ai-principles-08.md](/Users/ben/Documents/workspace/project/kanalabs/docs/index-ai-principles-08.md)
  视频服务 MVP 范围与明确不做项。
