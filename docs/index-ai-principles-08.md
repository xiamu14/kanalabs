# Super Assistant Video MVP Principles

## Principle Scope

在顶层产品原则、聊天页原则、结果对象原则、线程生命周期原则、主动服务原则和技术框架原则已经初步达成共识后，第一阶段需要明确一个单一且可验证的 MVP 目标。

本文件定义第一阶段 MVP 的业务目标、验证点、能力范围与明确不做项。

## MVP Thesis

第一阶段 MVP 不以“万能助手”为目标，而以“视频播放服务”作为第一条完整服务链路。

一句话概括：

第一阶段 MVP 不是做一个能播放视频的聊天页，而是用视频播放服务验证超级聊天页能否成为用户完成发现、选择、播放、继续与追更闭环的统一服务入口。

## Principle 82: The First MVP Goal Is A Video Service Loop, Not A General Assistant

第一阶段的目标应明确收敛为：

通过超级聊天页完成视频服务闭环，而不是同时覆盖多个生活领域。

这个闭环至少包括：

- 用户通过聊天表达视频需求
- 系统生成专用视频结果对象
- 用户从结果对象进入播放
- 系统保留继续观看关系
- 系统支持轻量追更或更新提醒

也就是说，MVP 验证的是一个“视频服务助手”闭环，而不是“大而全能力展示”。

## Principle 83: The MVP Must Prove Service, Not Just Playback

单纯“可以播放视频”不足以构成第一阶段 MVP 的成功。

第一阶段真正要验证的是：

- 用户是否愿意通过自然语言发起视频需求
- 系统是否能把需求转成结果对象而不是文本回答
- 用户是否能从聊天页直接进入播放
- 同一事项是否能形成线程并被继续推进
- 用户是否愿意使用继续观看与更新提醒

因此，视频播放能力只是底层能力，真正需要被验证的是服务闭环。

## Principle 84: The MVP Should Focus On Four Core Video Capabilities

第一阶段视频 MVP 应只聚焦四类核心能力：

- `Video Intent Intake`
  从自然语言理解视频需求。
- `Video Outcome Delivery`
  生成视频相关结果对象。
- `Video Playback Flow`
  从聊天页结果直接进入播放。
- `Video Follow-up Flow`
  支持继续观看与更新提醒。

任何不直接服务于这四类能力的功能，都不应优先进入 MVP。

## Principle 85: The MVP Must Support A Small But Real Set Of Video Outcomes

第一阶段视频服务应明确只支持少量但真实有价值的结果对象。

推荐优先支持：

- `Video Recommendation Result`
  模糊需求下的推荐结果。
- `Video Choice List Result`
  多候选方案或多资源选择。
- `Video Playback Result`
  可直接进入播放的结果。
- `Video Continue Result`
  可继续上次事项的结果。
- `Video Watch Result`
  已加入关注或更新提醒的结果。

这几类结果已经足够证明：

- 聊天页不是只吐文本
- 结果对象可以驱动服务动作
- 线程可以从即时结果延伸到持续关系

## Principle 86: The MVP Must Cover Four User Paths

第一阶段应至少稳定覆盖以下四条用户路径：

### Path A: Recommendation To Playback

- 用户表达模糊视频需求
- 系统返回推荐或候选
- 用户选择后进入播放

### Path B: Explicit Search To Playback

- 用户表达明确目标
- 系统返回可播放候选
- 用户选择或确认后进入播放

### Path C: Playback To Continue Watching

- 用户开始播放后离开当前事项
- 系统保留继续观看入口
- 用户之后可通过聊天或快捷入口继续

### Path D: Playback To Watch Update

- 用户表达持续关注意图
- 系统建立更新提醒或追更关系
- 后续通过轻量主动服务再次唤醒

只要这四条路径成立，第一阶段视频服务就具备了完整服务闭环雏形。

## Principle 87: The MVP Must Keep Follow-up Lightweight But Real

第一阶段的“持续服务”应保持轻量，不做重型追番/追剧系统。

优先只支持两类后续：

- `Continue Watching`
  让用户稍后继续当前视频事项。
- `Watch Update`
  让用户在内容更新时被再次提醒。

这已经足以验证：

- 线程不会一次性消失
- 系统具备最基础的长期关系能力
- 主动服务可以被限制在高价值、低复杂度场景

## Principle 88: The MVP Must Not Expand Into A Full Video Platform

第一阶段明确不做：

- 全量视频站聚合平台
- 复杂影视资料库系统
- 丰富多层内容发现页面
- 社交、评论、社区功能
- 下载、离线、多端同步等重型媒体能力
- 复杂推荐算法体系
- 复杂多源运维和后台管理系统
- 大而全追番/追剧产品形态

第一阶段的目标不是替代完整视频产品，而是验证超级聊天页是否能承载视频服务闭环。

## Principle 89: The MVP Must Keep The Assistant Core Visible

即使第一阶段只做视频服务，也不能退化成传统播放器壳子。

必须始终保留以下 Super Assistant 骨架：

- 聊天作为唯一主入口
- 线程作为事项组织方式
- 结果对象作为主要交付形式
- 继续观看和更新提醒作为持续关系入口
- 少量快捷继续入口作为高频回流点

如果这些骨架消失，项目就会退化成“有聊天输入的视频工具”，而不是视频服务助手。

## Principle 90: MVP Success Is Measured By Delegation Inside Video

第一阶段的成功，不应只看播放是否成功，还应看用户是否开始把视频相关事项交给系统处理。

更值得关注的判断包括：

- 用户是否愿意用自然语言表达视频需求
- 用户是否接受推荐/候选结果对象
- 用户是否会从结果对象直接播放
- 用户是否会保存继续观看
- 用户是否会开启更新提醒
- 用户是否会通过快捷入口回到之前的视频事项

也就是说，MVP 的北极星是：

用户是否愿意通过超级聊天页完成找视频、选视频、播视频、继续观看与追更的完整闭环，而不再依赖传统视频产品的信息组织方式。

## Practical MVP Shape

从产品层面看，第一阶段 MVP 最小可交付形态应包含：

- 一个超级聊天页
- 视频推荐/候选/播放结果对象
- 一个可播放的视频结果流转能力
- 一个继续观看入口
- 一个轻量更新提醒入口
- 一个少量高频快捷继续区

这已经足够验证产品骨架，而无需同时做其他领域能力。

## Relation To Principle 07

本文件在业务目标层面承接 [index-ai-principles-07.md](/Users/ben/Documents/workspace/project/kanalabs/docs/index-ai-principles-07.md)，主要补充：

- 第一阶段技术栈应首先服务于哪条真实用户闭环
- 为什么第一阶段不应做通用能力展示，而应做视频服务闭环验证
- 哪些技术能力在 MVP 中是必须的，哪些应明确延后

## Working Direction

后续如果继续细化，最自然的方向是：

- 第一阶段视频服务 MVP 的核心领域对象与线程关系
- 超级聊天页中的视频结果对象与播放器交互规则

## Related Principles

- [index-ai-principles-09.md](/Users/ben/Documents/workspace/project/kanalabs/docs/index-ai-principles-09.md)
  视频服务 MVP 的具体技术方案与实现约束。
