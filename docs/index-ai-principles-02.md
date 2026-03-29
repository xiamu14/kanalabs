# Super Assistant Outcome And Rendering Principles

## Principle Scope

在统一输入已经达成共识后，下一阶段需要收敛的是两件事：

- 编排结果如何保持异构
- 超级聊天页如何稳定渲染这些异构结果

本原则文档约束的是结果层与渲染层，不涉及具体技术实现。

## Product Continuation

统一输入已经确定，但系统不能因此把所有能力压扁成同一种回答。

系统应该做到：

- 输入统一
- 编排统一
- 结果异构
- 渲染收敛

一句话概括：

结果对象可以因场景而异，但在超级聊天页中，必须通过少数稳定容器、统一状态语言和明确动作出口来表达；异构体现在结果内容，不体现在交互心智。

## Principle 11: Orchestration Produces Outcomes, Not Replies

系统编排后的核心产物不是回复文本，而是结果对象。

回复文本仍然存在，但主要承担：

- 澄清
- 解释
- 过渡
- 总结

真正的用户价值应主要由结果对象承载。

结果对象的存在意义是让用户获得：

- 可直接消费的内容
- 可理解的状态结论
- 可选择的候选方案
- 可执行的计划安排
- 可持续委托的监控关系
- 可确认的代理边界

## Principle 12: Heterogeneous Outcomes, Convergent Rendering

系统内部的结果语义可以异构，但对用户呈现时的渲染协议应尽量收敛。

不应出现每新增一种能力，就新增一套全新的交互心智。

应坚持：

- 内部多样
- 外部克制
- 内容异构
- 容器收敛
- 状态统一
- 动作统一

这意味着：

- 不同服务可以产出不同结果对象
- 但这些对象应通过少数稳定的 UI 容器来表达
- 用户应学会“怎么看系统结果”，而不是每个领域重新学习一次

## Principle 13: Render By Result Mode, Not By Domain

超级聊天页中的结果，不应首先按领域表达，而应首先按系统正在以何种方式帮助用户来表达。

用户优先感知到的应是：

- 这是我现在能直接用的结果
- 这是系统在告诉我一个情况
- 这是系统让我在多个方案中做选择
- 这是系统给我的一段计划
- 这是系统已经替我开始跟踪的事情
- 这是需要我确认代理边界的事项

而不是：

- 这是媒体模块的卡片
- 这是财务模块的卡片
- 这是护肤模块的卡片

领域只是结果内容来源，不应成为聊天页里的首要组织语言。

## Principle 14: Use A Small Set Of Stable Rendering Containers

超级聊天页中应只保留少数基础渲染容器，以避免能力增长后 UI 爆炸。

建议的基础容器包括：

- `Message`
  纯文本解释、追问、确认、总结。
- `Card`
  单个结果对象的主承载容器。
- `List`
  多候选、多步骤、多异常点、多结果集合的承载容器。
- `Action Row`
  紧贴结果对象的统一动作出口。

其中：

- `Message` 承担语言层
- `Card` 承担结果层
- `List` 承担集合层
- `Action Row` 承担推进层

系统不应为每个领域发明独立的大组件体系。

## Principle 15: Standardize State Language Across All Outcomes

比容器更重要的是状态表达统一。

无论什么领域，用户都应明确感知系统当前处于哪种介入状态：

- `Inform`
  我在告诉你。
- `Suggest`
  我在建议你。
- `Prepare`
  我已经为你准备好了。
- `Execute`
  我已经替你做了或开始替你持续处理。
- `Confirm`
  这一步需要你确认。

这套状态语言应跨所有结果对象复用，用来建立：

- 掌控感
- 可预测性
- 可解释性
- 信任感

## Principle 16: Action Closure Is More Important Than Information Completeness

在超级聊天页中，结果对象的第一层表达，应优先服务于行动闭环，而不是信息完整性。

用户首先应该快速看懂三件事：

- 这是什么结果
- 为什么现在给我
- 我下一步能做什么

更完整的解释、详细推导、展开信息应作为第二层，而不是默认铺满主聊天流。

默认表达应偏向：

- 简洁摘要
- 明确状态
- 少量关键内容
- 直接动作出口

## Principle 17: Distinguish Embedded Results From Docked Results

并非所有结果对象都只适合存在于聊天流中。

结果在产品中的存在形式应区分为两类：

- `Embedded Result`
  作为当前线程的一部分嵌入聊天流，适合首次出现和即时处理。
- `Docked Result`
  虽然在聊天中出现过，但后续需要在聊天页的持续状态区、线程摘要区或快捷继续区中保持可达。

适合成为 `Docked Result` 的通常包括：

- 持续计划
- 长期监控
- 待处理高价值结果
- 可一键继续的当前事项

聊天流负责首次交付，停靠位负责持续可达。

## Principle 18: Express Relations Between Outcomes, Not Just Outcomes Themselves

系统不仅要渲染单个结果对象，还要表达结果之间的关系。

用户需要理解一个结果是：

- 新结果
- 旧事项的新进展
- 对之前方案的替代
- 等待确认的下一步
- 当前正在推进的主结果
- 已转入长期跟踪的状态

如果关系语义不清晰，用户会感知为：

- 系统反复说同一件事
- 新旧结果互相覆盖
- 聊天页只是堆了一堆卡片

因此，结果关系表达应成为渲染协议的一部分。

## Principle 19: The Chat Page Is A Service Operating Surface

超级聊天页虽然是唯一主入口，但它的本质不是消息窗口，而是服务操作面。

它需要同时承载：

- 对话输入
- 结果对象
- 线程推进
- 状态摘要
- 快捷继续
- 代理边界确认

因此，聊天页应被理解为：

一个以对话为骨架、以结果对象为核心内容、以动作出口为闭环、以持续状态为补充层的服务操作页。

## Relation To Principle 01

本文件是对 [index-ai-principles-01.md](/Users/ben/Documents/workspace/project/kanalabs/docs/index-ai-principles-01.md) 的展开，重点补充：

- 原则 1
  超级聊天页作为唯一主入口时，结果对象如何承载服务。
- 原则 2
  服务线程在聊天页中的结果呈现方式。
- 原则 5
  主动服务进入聊天页后，应如何以结果对象表达。
- 原则 7
  `Inform / Suggest / Prepare / Execute` 等代理边界如何通过统一状态语言体现。

## Working Direction

后续如果继续细化，应优先沿两个方向展开：

- 结果对象的最小通用结构
- 超级聊天页中的线程区、状态区和快捷入口之间的版面关系

## Related Principles

- [index-ai-principles-03.md](/Users/ben/Documents/workspace/project/kanalabs/docs/index-ai-principles-03.md)
  结果对象的最小通用结构。
