# Super Assistant Thread Lifecycle Principles

## Principle Scope

在统一输入、异构结果、结果对象骨架和超级聊天页版面层级都已初步成立后，下一步需要收敛的是：

- 一条服务线程在页面中的完整生命周期
- 线程如何从发起走向停靠、唤醒、收束
- 主动消息、停靠结果、快捷入口之间如何处理优先级冲突

本文件关注的是服务线程在产品界面中的状态流转原则，不涉及具体实现。

## Product Continuation

如果超级聊天页是统一入口，服务线程是基本单位，结果对象是主要交付物，那么系统下一步必须回答：

- 一件事什么时候进入主舞台
- 什么时候退出主舞台
- 什么时候进入停靠区
- 什么时候再次被唤醒
- 多件事同时存在时，谁应该优先占据注意力

一句话概括：

服务线程应像被系统正式接手的生活事项一样，在超级聊天页中经历发起、推进、停靠、唤醒、收束的完整生命周期；任何主动事件、结果更新和快捷继续，都必须服从同一套线程优先级规则。

## Principle 41: A Thread Is A Managed Service Lifecycle

服务线程不是聊天记录，而是一件被系统管理的事项生命周期。

一条完整线程在产品层面至少会经历以下阶段：

- `Invoked`
  事项被用户或系统唤起。
- `Clarified`
  事项所需的关键理解已补全。
- `Produced`
  第一轮结果已出现。
- `Acted`
  用户或系统已基于结果推进一步。
- `Docked`
  事项暂不占据主舞台，但仍持续存在。
- `Reawakened`
  因新事件重新进入用户注意力。
- `Resolved`
  当前事项已完成、结束或转交为长期后台状态。

这些阶段不一定全部显式展示，但它们应成为线程状态流转的统一骨架。

## Principle 42: Only One Thread Should Own Primary Attention At A Time

无论后台存在多少线程，聊天页的主舞台在任一时刻都应由一条主要线程主导。

这条原则保证：

- 用户注意力聚焦
- 结果推进有连续性
- 系统不会同时要求用户处理多件事

其他线程可以存在，但应通过停靠、摘要或排队方式存在，而不应争抢主舞台。

## Principle 43: Move Threads Off The Main Stage As Soon As The Next Step Is Clear

线程不应长期占据主舞台。

当一条线程满足以下任一条件时，应优先退出主舞台，进入停靠或收束：

- 当前结果已交付，下一步不需要立即继续
- 已进入持续监控或计划跟踪
- 用户已选择稍后处理
- 当前主要价值已经完成

这条原则的核心是：

主舞台是为了推进，不是为了囤积事项。

## Principle 44: Docking Is A State Transition, Not A Visual Trick

线程从主舞台进入停靠区，不是简单换个地方显示，而是一次服务状态转移。

这意味着线程在进入停靠态时，应同时明确：

- 当前已完成到哪一步
- 后续由谁继续推进
- 会在什么条件下再次浮现
- 用户能否一键继续

如果停靠只是视觉折叠而不是状态转移，那么：

- 线程边界会模糊
- 后续唤醒会变得混乱
- 用户会不知道系统是否真的接住了这件事

## Principle 45: Reawakening Must Preserve Continuity

线程再次被唤醒时，用户应感知为“那件事的继续”，而不是“又来了一个新事项”。

因此，每次唤醒都应尽量保留连续性：

- 保留原事项身份
- 保留历史结果关系
- 明确说明这次为什么再次出现
- 直接进入下一步，而不是要求重新开始

这条原则适用于：

- 更新提醒
- 计划推进
- 条件命中
- 旧线程上的新洞察
- 用户再次提起相同事项

## Principle 46: Resolve Threads Aggressively, Preserve Relationships Quietly

线程要尽早结束当前活跃态，但系统与用户的关系不一定结束。

也就是说：

- 线程的当前推进可以结束
- 与这件事相关的长期委托、偏好、监控关系可以继续保留

例如：

- 今晚播放线程可以结束，但追更关系继续存在
- 本周分析线程可以结束，但预算监控关系继续存在
- 一次护肤计划线程可以结束，但周期提醒继续存在

这条原则有助于保持聊天页清爽，同时不丢失长期助手关系。

## Principle 47: Use A Single Priority Ladder Across All Thread Events

无论是用户新输入、系统主动消息、停靠结果更新还是快捷入口继续，都应服从同一套优先级梯度，而不能各自为政。

建议的优先级梯度为：

- `Primary`
  当前必须占据主舞台的事项。
- `Secondary`
  应在停靠区显著可见，但不打断当前事项。
- `Queued`
  进入摘要或待处理列表。
- `Silent`
  只更新后台状态，不主动露出。

这样可以保证：

- 主动消息不会无规则插入
- 快捷入口不会反客为主
- 停靠结果不会无限膨胀
- 用户新输入仍具有最高解释优先级

## Principle 48: User Input Usually Overrides Passive Events

当用户正在主动推进某个线程时，系统应默认优先尊重当前输入，而不是让被动事件抢占主舞台。

这意味着：

- 新的主动提醒通常不应打断正在进行的用户事项
- 非紧急监控命中应优先进入停靠区或摘要区
- 快捷入口不应覆盖当前线程

只有在明确高优先级、时间敏感或强委托的情况下，系统才应中断当前主线。

## Principle 49: Quick Re-entry Should Promote Dormant Value, Not Create Noise

快捷继续区的职责是降低恢复成本，而不是制造更多入口。

因此，只有满足以下条件的事项才值得进入快捷继续区：

- 用户近期确实高频使用
- 当前时段/情境下具有明显相关性
- 线程当前确实存在待推进价值
- 一键继续能显著减少表达和跳转成本

如果只是“可能有用”，通常不该进入快捷继续区。

## Principle 50: A Thread Needs A Clear Next Responsibility

线程在每个阶段都应清楚“下一步由谁负责”。

下一责任方只能是三类之一：

- `User`
  需要用户决定、确认或消费。
- `System`
  系统会继续监控、准备、更新或等待条件触发。
- `Dormant`
  当前无需任何一方动作，仅保留可再次激活的上下文。

如果线程在任一阶段没有明确下一责任方，就会进入模糊区：

- 用户不知道该不该管
- 系统不知道该不该继续
- 聊天页开始堆积半完成事项

## Principle 51: Lifecycle Clarity Is More Important Than Visual Complexity

线程页面生命周期最重要的不是视觉上有多少层，而是状态转换是否清楚。

如果生命周期清楚，即使界面简洁，用户也会感到：

- 事情被接住了
- 没有丢
- 我知道现在该不该处理
- 我知道以后系统会不会再出现

反之，如果生命周期不清楚，再丰富的视觉层也只会变成噪音。

## Practical Lifecycle Model

从产品层面看，一条线程在页面中应至少支持以下几种操作路径：

- `New -> Active -> Resolved`
  一次性事项的快速完成路径。
- `New -> Active -> Docked -> Reawakened -> Resolved`
  具有后续跟进的事项路径。
- `New -> Active -> Docked -> Ongoing`
  被系统长期代管但暂不需要再次主动作声的路径。
- `Active -> Docked -> Quick Re-entry -> Active`
  通过快捷继续区恢复事项的路径。

这些路径共同构成超级聊天页中的服务连续性。

## Relation To Principle 04

本文件是对 [index-ai-principles-04.md](/Users/ben/Documents/workspace/project/kanalabs/docs/index-ai-principles-04.md) 的继续展开，重点补充：

- 主舞台、停靠区、摘要区、快捷继续区之间的状态流转
- 主动消息如何选择进入层级
- 停靠结果如何重新回到主线程
- 线程何时应该结束、何时只退出活跃态

## Working Direction

后续如果继续细化，最自然的方向是：

- 超级聊天页中的主动服务策略与注意力预算规则
- 第一阶段最适合进入该线程系统的能力范围与产品边界

## Related Principles

- [index-ai-principles-06.md](/Users/ben/Documents/workspace/project/kanalabs/docs/index-ai-principles-06.md)
  主动服务策略与注意力预算规则。
