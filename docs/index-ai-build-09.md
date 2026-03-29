# Super Assistant Build 09: Minimal Watch, Thread Reawaken, And Light Proactive Service

## Scope

本文件定义第四批实现的具体范围：

- 落最小 `watch relation`
- 打通线程再次唤醒
- 建立最小主动服务链路
- 让视频 MVP 从“能播”进入“会回来提醒”

这一步仍然只围绕视频服务，不扩展到多领域 assistant。

## Batch 4 Goal

第四批唯一目标是打通最小持续服务闭环：

`video.playback -> create watch -> background check -> thread reawaken -> user returns`

同时满足：

- watch relation 真正落库
- 后台 job 能检查并命中更新
- 系统能把旧线程再次带回用户面前
- 主动服务保持克制，不引入复杂通知平台

一句话概括：

第四批是把视频 MVP 从“一次性播放工具”推进到“有最小追更能力的服务助手”。

## Required Outcome Of Batch 4

第四批完成后，系统至少应具备：

- 用户可以在视频结果上开启 watch
- `video_watch_subscriptions` 真正被写入
- 后台任务可扫描活跃 watch
- 命中更新后，系统可在原线程上生成新结果或新事件
- 聊天页可在 thread summary / docked 区显示该更新
- 用户可从这个更新结果重新进入播放或继续处理

## Hard Boundaries

第四批明确不做：

- 完整番剧/剧集数据库
- 多 source 更新比对
- 丰富通知中心
- 邮件/推送/短信通道
- 复杂主动服务策略引擎
- 通用多领域 reawaken 机制

第四批只做视频场景下最小 watch + reawaken。

## Required User Path

第四批必须至少稳定支持以下路径：

### Path 1: Enable Watch

1. 用户在某个视频结果上点击“有更新告诉我”
2. 系统创建 `video.watch` outcome
3. watch relation 落库

### Path 2: Watch Hit

1. 后台 job 检测到 watch 对象有更新
2. 系统在原线程上生成一个新的结果对象
3. 该线程进入 `secondary` 或 `queued` 可见状态

### Path 3: Reawaken To Playback

1. 用户看到更新后的线程摘要或停靠结果
2. 用户点击继续
3. 系统重新进入播放闭环

## Watch Scope Freeze

第四批 watch relation 只允许服务于“后续有更新再告诉我”这一类委托。

第一阶段不扩展为：

- 收藏
- 稍后看
- 订阅列表管理
- 通用监控系统

这样可以保持 watch 语义稳定。

## Canonical Watch Model

第四批 watch relation 必须围绕这些字段工作：

- `user_id`
- `thread_id`
- `source_id`
- `series_key`
- `title`
- `status`
- `last_checked_at`
- `last_seen_version`
- `last_match_payload`

要求：

- `series_key` 是 watch 的业务定位键
- `last_seen_version` 用来判断是否出现更新
- `last_match_payload` 保存最近一次命中的轻量结果

## Batch 4 Services

第四批至少需要真正填充以下 service：

- `VideoWatchService`
- `VideoThreadService`
- `WatchCheckJob`

### `VideoWatchService`

职责：

- 创建 watch
- 暂停 watch
- 关闭 watch
- 基于命中结果生成 thread reawaken payload

### `VideoThreadService`

职责：

- 负责把“命中更新”映射成线程事件
- 决定该线程是进入 `secondary` 还是 `queued`
- 生成适合聊天页消费的 outcome / summary

### `WatchCheckJob`

职责：

- 定期扫描活跃 watch
- 对每个 watch 调用 source-specific check logic
- 命中时触发 thread update

## Required Capability And Action Scope

第四批真正需要启用的动作与能力只有少量：

### Capability

- `video.create-watch`

说明：

- 第四批后台 job 不一定通过 capability registry 调用
- 它可以直接走 domain service

### Actions

- `video.watch-enable`
- 可选：复用 `video.play`

## Recommended Batch 4 Flow

推荐固定以下链路：

1. 用户在 `video.playback` 或 `video.options` 上点击 watch 动作
2. action handler 调用 `VideoWatchService.createWatch()`
3. 服务端生成 `video.watch` outcome
4. 后台 job 周期扫描活跃 watch
5. 某 watch 命中更新
6. 调用 `VideoThreadService.reawakenThreadForWatchHit()`
7. 在线程上写入一个新的结果对象
8. 线程状态更新为 `secondary` 或 `queued`
9. 前端下次获取 thread summaries 时可见

## Minimal Watch Check Strategy

第四批 watch 检查必须保持简单。

允许的策略：

- 基于 source 返回的版本号/链接变化检查
- 基于轻量 payload 比较

不要求：

- 复杂 HTML 差异分析
- 全站内容归一化
- 多源聚合判断

换句话说，第四批只需要“能工作”，不需要“全能”。

## Thread Reawaken Rule

第四批必须明确：

- watch 命中不是创建一个无关新线程
- 默认应回到原 `thread_id`
- 如果原线程已 `resolved`，也可以重新进入可见状态

建议规则：

- 若线程仍存在，则更新其 `last_activity_at`
- 优先把线程标为 `secondary`
- 若当前已有更高优先级活跃线程，不打断主舞台

## Reawaken Outcome Type

第四批不新增全新 outcome type。

推荐直接复用：

- `video.watch`
  作为“已开启 watch”与“watch 命中更新”的统一类型

区别通过：

- `state`
- `summary`
- `reason`
- `payload`

来表达。

例如：

- 初次创建 watch：`state = execute`
- 命中更新后：`state = inform`

## Minimal `video.watch` Outcome Shapes

### Create Watch

```json
{
  "type": "video.watch",
  "state": "execute",
  "title": "已开始关注更新",
  "summary": "这部内容更新后我会再告诉你。",
  "reason": "你开启了更新提醒。",
  "payload": {
    "seriesKey": "series_1",
    "status": "active"
  },
  "persistence": "ongoing"
}
```

### Watch Hit

```json
{
  "type": "video.watch",
  "state": "inform",
  "title": "你关注的内容有更新",
  "summary": "已发现新的可处理结果。",
  "reason": "这是你之前开启的更新提醒。",
  "payload": {
    "seriesKey": "series_1",
    "status": "active",
    "hasUpdate": true
  },
  "persistence": "ongoing"
}
```

## Frontend Requirements For Batch 4

第四批前端至少要支持：

- `video.watch` renderer 区分创建态和命中态
- thread summary 中展示“有更新”的线程
- quick re-entry 可选择性展示命中更新的线程

注意：

- 第四批不要求真正的系统推送
- 聊天页刷新或轮询加载 thread summary 即可先满足需求

## Background Job Requirements

第四批必须新增最小 job 文件：

```text
src/server/jobs/watch-check.ts
```

要求：

- 能扫描活跃 watch
- 能输出明确日志
- 能在命中更新时写数据库

开发阶段允许：

- 手动命令触发
- 页面按钮触发一个 debug route

生产级 cron 可以后补。

## Suggested Batch 4 File List

第四批至少应真正填充这些文件：

```text
src/server/domain/video/watch-service.ts
src/server/domain/video/thread-service.ts
src/server/jobs/watch-check.ts
src/server/capabilities/video-create-watch.ts
src/app/chat/renderers/video-watch-renderer.tsx
```

如果需要 debug 手动触发，也可以新增：

```text
src/server/hono/routes/watch-debug-run.ts
src/routes/api.watch.debug-run.ts
```

但这不是必须项。

## Batch 4 Explicitly Deferred

第四批明确暂缓：

- 真正的浏览器推送
- 邮件通知
- 跨设备通知同步
- 用户自定义通知频率
- 跨领域 watch abstraction

## Batch 4 Success Definition

第四批成功的最低标准是：

- 用户可以在视频结果上开启 watch
- 数据库里存在真实活跃 watch relation
- 开发环境中可触发一次 watch check
- 命中后原线程会重新变得可见
- 聊天页能展示一个“有更新”的结果对象

## Review Checklist

提交第四批代码评审时，应重点检查：

- watch relation 是否真正落库
- 后台 job 是否真正能命中并写回线程
- reawaken 是否回到原线程而不是创建新线程
- 主动服务是否仍然保持克制
- 前端是否能从 summary / docked 位置恢复到该线程

## Next Build Document

下一份建议继续写：

- `index-ai-build-10.md`

主题建议为：

- MVP 冻结版开发顺序、联调计划与验收清单
