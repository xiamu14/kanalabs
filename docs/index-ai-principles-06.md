# Super Assistant Proactive Service Principles

## Principle Scope

在统一输入、异构结果、结果对象骨架、聊天页分层和线程生命周期都已初步成立后，下一步要收敛的是：

- 系统什么时候应该主动出现
- 主动出现应以什么强度发生
- 如何控制打扰感与价值密度
- 如何把主动服务纳入统一线程体系

本文件关注的是主动服务策略与注意力预算规则，不涉及推送通道或具体实现。

## Product Continuation

主动服务是 Super Assistant 与普通聊天工具的核心差异之一。

但系统不应因为“知道了新信息”就自动出现。主动服务的标准，不是系统有话可说，而是系统此刻出现是否值得占用用户注意力。

一句话概括：

主动服务必须被视为对用户注意力预算的审慎使用权；它不是系统表达存在感的方式，而是系统在合适时机替用户接住未来认知与行动负担的方式。

## Principle 52: Proactive Service Must Be Justified By Saved Future Cost

主动服务只有在能够显著降低用户未来成本时才成立。

这里的“未来成本”主要包括：

- 搜索成本
- 理解成本
- 选择成本
- 遗忘成本
- 切换成本

如果一次主动出现不能明显节省这些成本之一，它通常不值得打扰用户。

## Principle 53: New Information Alone Is Never Enough

系统是否掌握了新信息，并不自动构成主动服务的理由。

以下情况本身都不足以触发主动服务：

- 模型觉得用户可能会喜欢
- 某个数据刚刚变化了
- 系统新生成了一份分析
- 某类内容更新了但并不显著

主动服务必须基于：

- 明确委托
- 计划推进
- 高信号变化
- 强场景相关性

否则应优先选择静默更新或等待用户主动提起。

## Principle 54: Only Three Sources Legitimately Trigger Proactive Service

系统主动服务的合法来源应尽量收敛为三类：

- `Delegated`
  用户明确委托过系统以后继续处理。
- `Planned`
  已存在的计划自然推进到下一阶段。
- `Significant Change`
  某个已被关注的对象发生了足够显著的变化。

这三类之外的主动出现，应被高度克制。

收敛主动来源的目的，是防止系统退化成：

- 自说自话的推荐流
- 到处刷存在感的通知器
- 低价值的信息广播器

## Principle 55: Proactive Service Needs A Strength Ladder

主动服务不应只有“发”与“不发”两种状态，而应沿统一强度梯度表达：

- `Interrupt`
  值得打断当前注意力。
- `Pin`
  不打断，但应显著挂起。
- `Queue`
  进入待处理摘要或线程摘要。
- `Silent`
  仅更新系统内部状态与关系，不主动露出。

这条梯度应覆盖所有主动服务，不允许不同模块自行发明强度语义。

## Principle 56: Most Proactive Events Should Not Interrupt

默认情况下，多数主动事件都不应打断当前主舞台。

真正适合 `Interrupt` 的通常只有：

- 明确时间敏感
- 明确高委托
- 延迟处理会明显损失价值
- 与当前上下文存在强冲突风险

大多数主动服务更适合：

- `Pin`
- `Queue`
- `Silent`

这条原则的目的是让系统形成“少打断、高命中”的人格。

## Principle 57: Proactive Service Must Enter The Smallest Necessary Layer

系统主动事件进入聊天页时，应优先选择最小必要的页面层级。

也就是说：

- 能静默就不要排队
- 能排队就不要挂起
- 能挂起就不要打断

只有在更低层级无法达成服务价值时，才升级到更强层级。

这条原则和线程系统配合后，能够有效避免：

- 聊天页被主动事件淹没
- 用户当前事项不断被切断
- 所有变化都看起来像必须立即处理

## Principle 58: Attention Budget Is A First-Class Product Constraint

系统管理的不是消息发送频率，而是用户注意力预算。

也就是说，主动服务策略必须始终考虑：

- 今天已经占用了多少次注意力
- 同类主题最近是否过密
- 用户最近对主动服务的接受度如何
- 当前时间段是否适合打扰
- 是否已有更高优先级事项在等待

注意力预算不是局部模块决策，而应是系统级约束。

## Principle 59: Proactive Service Must Be Context-Aware In Timing

同样一条主动服务，在不同时机价值完全不同。

因此，主动服务不仅要判断“是否值得出现”，还要判断“现在是否适合出现”。

判断时机至少应考虑：

- 当前时段
- 当前设备与场景
- 当前是否存在活跃线程
- 该事项与当前生活节奏是否相关
- 是否接近最佳行动窗口

时机错误的主动服务，即使内容正确，也会显得打扰。

## Principle 60: Every Proactive Event Needs A Minimal Action Path

主动服务不应只是通知，而应尽量附带最短行动路径。

也就是说，用户看到主动结果后，应能立刻完成以下之一：

- 立即处理
- 稍后处理
- 忽略本次
- 调整策略
- 停止类似主动服务

如果一条主动服务既不值得马上处理，也不能顺滑延后，它通常不该以高强度出现。

## Principle 61: Proactive Service Must Improve, Not Erode, Delegation Trust

主动服务的长期目标不是更活跃，而是让用户越来越相信：

- 系统只会在值得的时候出现
- 系统真的能替我少操心
- 系统不会因为掌握了信息就乱插话

因此，主动服务的质量应优先高于数量。

系统应更追求：

- 命中率
- 接受率
- 被继续推进的比例

而不是：

- 触达次数
- 推送频率
- 露出数量

## Principle 62: Every Proactive Event Should Have A Clear Exit

主动服务必须允许用户轻松表达：

- 这次先不要
- 稍后再说
- 别再为这件事主动提醒我
- 以后类似情况你直接怎么做

也就是说，主动服务本身也在不断协商代理边界。

如果用户无法轻松修正系统的主动行为，系统很快会失去信任。

## Principle 63: Silent Updates Are A Core Capability, Not A Fallback

静默更新不是低级处理方式，而是成熟助手的重要能力。

很多事件更适合：

- 更新线程状态
- 更新监控关系
- 更新用户模型
- 更新快捷入口候选

而不是直接通知用户。

一个高级助手的重要特征，就是知道什么时候该沉默。

## Principle 64: Proactive Service Must Always Belong To A Thread Or A Relationship

主动服务不应像随机生成的系统广播。

每一次主动出现，都应能被解释为：

- 某条现有线程的新事件
- 某段长期关系的自然推进
- 某项明确委托的兑现

如果一条主动服务无法归属于已有线程或关系，它通常就不够正当。

这条原则能有效避免聊天页被无来源的信息侵入。

## Practical Proactive Model

从产品层面看，一个合格的主动服务事件，至少应同时回答以下问题：

- 它为什么值得现在出现
- 它来自哪条线程或哪段关系
- 它应该进入哪一层页面
- 它占用了多少注意力预算
- 用户现在能否快速处理或延后
- 如果用户不处理，系统接下来会怎么做

## Relation To Principle 05

本文件是对 [index-ai-principles-05.md](/Users/ben/Documents/workspace/project/kanalabs/docs/index-ai-principles-05.md) 的继续展开，重点补充：

- 线程生命周期中的被动唤醒如何合法发生
- `Primary / Secondary / Queued / Silent` 如何与主动强度映射
- 用户当前事项为何通常优先于被动事件
- 停靠、摘要、静默三层如何共同承接主动服务

## Working Direction

后续如果继续细化，最自然的方向是：

- 第一阶段适合纳入该系统的能力范围与优先级
- 超级聊天页中的视觉语言、状态语言与交互动作的一致性原则

## Related Principles

- [index-ai-principles-07.md](/Users/ben/Documents/workspace/project/kanalabs/docs/index-ai-principles-07.md)
  技术框架原则与实现边界。
