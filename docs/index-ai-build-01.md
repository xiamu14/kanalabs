# Super Assistant Build 01: Core Database Schema

## Scope

本文件是第一份真正面向开发的 build 文档。

目标是把视频服务 MVP 所需的核心数据库对象收敛成可实现的 PostgreSQL + Drizzle schema 方案，供开发与评审直接使用。

本文件只覆盖：

- 表职责
- 字段设计
- 关系约束
- MVP 阶段必须存在的索引与枚举

本文件不覆盖：

- API contract
- 前端 renderer contract
- UI 细节

## Fixed Stack

本文件默认以下技术前提已经锁定：

- `PostgreSQL`
- `drizzle-orm`
- `drizzle-kit`
- `postgres`
- `TypeScript`
- `better-auth`

## Database Principles

第一阶段数据库设计必须遵守以下约束：

- PostgreSQL 是主事实真相源
- 认证主模型以 `better-auth` 兼容为前提
- 聊天原始记录和长期记忆必须分开
- 线程、结果对象、动作记录必须可追踪
- outcome payload 允许异构，但 outcome type 必须收敛
- 所有用户可感知行为都必须能回放到线程
- 支付 provider 不是权限真相源，`entitlements` 才是

## Schema Modules

建议把 schema 文件拆成：

```text
src/db/schema/
  auth.ts
  threads.ts
  thread-messages.ts
  outcomes.ts
  outcome-actions.ts
  video-continue-sessions.ts
  video-watch-subscriptions.ts
  memory-summaries.ts
  entitlements.ts
  billing-events.ts
  enums.ts
```

说明：

- 账户相关 schema 不再自定义散落在 `users.ts`
- 统一以 `better-auth` 所需表为基础，放入 `auth.ts`
- 业务层一律通过 `user_id` 关联到 `better-auth` 的 `user` 主表

## Shared Enums

第一阶段建议显式定义这些枚举。

### Thread Status

- `active`
- `docked`
- `waiting_user`
- `waiting_system`
- `resolved`

### Thread Priority

- `primary`
- `secondary`
- `queued`
- `silent`

### Message Role

- `user`
- `assistant`
- `system`

### Outcome Type

- `system.message`
- `video.recommendation`
- `video.options`
- `video.playback`
- `video.continue`
- `video.watch`

### Outcome State

- `inform`
- `suggest`
- `prepare`
- `execute`
- `confirm`

### Outcome Persistence

- `immediate`
- `short_lived`
- `ongoing`

### Action Type

- `video.play`
- `video.choose-option`
- `video.continue-playback`
- `video.watch-enable`

### Action Status

- `available`
- `executed`
- `disabled`
- `expired`

### Watch Status

- `active`
- `paused`
- `resolved`

### Entitlement Source

- `system`
- `polar`
- `stripe`
- `apple_iap`
- `google_play`

## Table 1: better-auth user

职责：

- 系统用户主身份表
- 由 `better-auth` 驱动
- 作为全部业务对象的 `user_id` 外键目标

建议字段：

- `id`
- `email`
- `name`
- `email_verified`
- `image`
- `created_at`
- `updated_at`

说明：

- MVP 阶段不要在 `user` 表中堆太多产品偏好
- `timezone`、`locale`、产品设置建议拆到独立业务表
- 账户认证 schema 应优先遵循 `better-auth` 官方 Drizzle 结构

## Table 2: better-auth session

职责：

- 登录会话
- 服务端鉴权
- SSE / action API 的用户识别基础

建议按 `better-auth` 官方 schema 落地，不在业务层自定义扩展核心字段。

## Table 3: better-auth account

职责：

- 外部登录提供商账户绑定

建议按 `better-auth` 官方 schema 落地。

## Table 4: better-auth verification

职责：

- 邮箱验证、magic link、验证码类能力预留

建议按 `better-auth` 官方 schema 落地。

## Table 5: user_profiles

职责：

- 保存产品层面的用户基础资料与偏好
- 与认证身份解耦

建议字段：

- `user_id`
- `timezone`
- `locale`
- `created_at`
- `updated_at`

说明：

- `user_profiles.user_id` 对应 `better-auth user.id`
- 第一阶段只保留最少字段
- 以后产品层设置优先扩这个表，而不是污染 auth 表

## Table 6: threads

职责：

- 服务线程主记录
- 表示一件被系统接手的事项

建议字段：

- `id`
- `user_id`
- `title`
- `status`
- `priority`
- `current_outcome_id`
- `docked_at`
- `resolved_at`
- `last_activity_at`
- `created_at`
- `updated_at`

建议说明：

- `title` 用于线程摘要和快捷继续
- `current_outcome_id` 指向当前主结果，不必强制唯一
- `last_activity_at` 用于排序

必要索引：

- `(user_id, last_activity_at desc)`
- `(user_id, status, last_activity_at desc)`

## Table 7: thread_messages

职责：

- 保存聊天流中的原始文本消息
- 保留 AI 对话来源
- 不承担长期记忆角色

建议字段：

- `id`
- `thread_id`
- `role`
- `content`
- `created_at`

必要索引：

- `(thread_id, created_at asc)`

说明：

- 这里不存结构化 outcome
- 不把它当 memory

## Table 8: outcomes

职责：

- 保存所有结构化结果对象
- 是聊天页 renderer 的主要数据来源

建议字段：

- `id`
- `thread_id`
- `type`
- `state`
- `persistence`
- `title`
- `summary`
- `reason`
- `payload`
- `is_docked`
- `sort_order`
- `created_at`
- `updated_at`

字段说明：

- `title`
  结果对象标题
- `summary`
  给用户的短摘要
- `reason`
  为什么现在出现
- `payload`
  `jsonb`，承载领域专用内容
- `is_docked`
  是否进入停靠区
- `sort_order`
  用于同一批结果的稳定排序

必要索引：

- `(thread_id, created_at asc)`
- `(thread_id, is_docked, updated_at desc)`
- `(type, created_at desc)`

约束：

- `type` 只能取固定枚举
- `payload` 可以异构，但必须由应用层 zod 校验

## Table 9: outcome_actions

职责：

- 保存结果对象上的可执行动作
- 为 UI 提供稳定 action source

建议字段：

- `id`
- `thread_id`
- `outcome_id`
- `type`
- `label`
- `status`
- `requires_confirmation`
- `input_payload`
- `executed_at`
- `created_at`

字段说明：

- `input_payload`
  `jsonb`，动作用的参数
- `requires_confirmation`
  供后续授权边界扩展
- `outcome_actions` 只承载 outcome-level action，不承载线程控制
- `thread.snooze` 仅通过 `threads.snoozed_until` 和 thread endpoint 表达，不写入本表

必要索引：

- `(outcome_id, created_at asc)`
- `(thread_id, status, created_at desc)`

## Table 10: video_continue_sessions

职责：

- 保存继续观看关系
- 支持“继续播放”结果对象

建议字段：

- `id`
- `user_id`
- `thread_id`
- `source_id`
- `video_key`
- `title`
- `poster_url`
- `playback_url`
- `position_seconds`
- `duration_seconds`
- `last_watched_at`
- `created_at`
- `updated_at`

字段说明：

- `video_key`
  业务侧用于定位同一视频的稳定键
- `playback_url`
  MVP 可以先保存当前可回放地址或可重建地址

必要索引：

- `(user_id, last_watched_at desc)`
- `(user_id, video_key)`

约束：

- `position_seconds >= 0`
- 对同一 `(user_id, video_key)` 应考虑唯一约束

## Table 11: video_watch_subscriptions

职责：

- 保存用户已开启的更新提醒或追更关系

建议字段：

- `id`
- `user_id`
- `thread_id`
- `source_id`
- `series_key`
- `title`
- `status`
- `last_checked_at`
- `last_seen_version`
- `last_match_payload`
- `created_at`
- `updated_at`

字段说明：

- `series_key`
  业务侧用于标识同一剧集对象
- `last_seen_version`
  可保存最近已知更新标识
- `last_match_payload`
  `jsonb`，保存最近命中的原始信息摘要

必要索引：

- `(user_id, status, updated_at desc)`
- `(status, last_checked_at asc)`
- `(user_id, series_key)`

## Table 12: memory_summaries

职责：

- 保存对未来服务有用的轻量记忆摘要

MVP 阶段只存三类：

- `preference`
- `state`
- `delegation`

建议字段：

- `id`
- `user_id`
- `kind`
- `key`
- `summary`
- `payload`
- `confidence`
- `last_confirmed_at`
- `expires_at`
- `created_at`
- `updated_at`

字段说明：

- `kind`
  摘要类型
- `key`
  去重键，如 `video.output_style`
- `summary`
  短文本摘要
- `payload`
  `jsonb`，结构化内容
- `confidence`
  应用层使用，表示该记忆可靠度

必要索引：

- `(user_id, kind, updated_at desc)`
- `(user_id, key)`
- `(expires_at)`

说明：

- 该表不保存完整聊天历史
- 可衰减、可修正、可撤销由应用层保证

## Table 13: entitlements

职责：

- 系统内部商业权限真相源
- 不直接暴露 provider-specific 结账对象

建议字段：

- `id`
- `user_id`
- `key`
- `value`
- `source`
- `starts_at`
- `expires_at`
- `created_at`
- `updated_at`

字段说明：

- `key`
  例如 `video.watch.enabled`
- `value`
  MVP 可先用 `jsonb`
- `source`
  来自 system / polar / stripe / iap

必要索引：

- `(user_id, key)`
- `(user_id, expires_at)`

## Table 14: billing_events

职责：

- 保存支付与订阅事件
- 为后续 Polar / Stripe / IAP 接入预留

建议字段：

- `id`
- `provider`
- `event_type`
- `external_event_id`
- `user_id`
- `payload`
- `received_at`

必要索引：

- `(provider, external_event_id)`
- `(user_id, received_at desc)`

说明：

- MVP 阶段这张表可以先只保留结构和写入能力
- 不要求立刻消费全部事件

## Relationship Rules

MVP 阶段明确约束以下关系：

- `better-auth user` 1:n `threads`
- `better-auth user` 1:1 `user_profiles`
- `threads` 1:n `thread_messages`
- `threads` 1:n `outcomes`
- `outcomes` 1:n `outcome_actions`
- `threads` 0:n `video_watch_subscriptions`
- `better-auth user` 0:n `video_continue_sessions`
- `better-auth user` 0:n `memory_summaries`
- `better-auth user` 0:n `entitlements`

说明：

- `video_continue_sessions` 与 `threads` 可以是弱关联
- 继续观看关系本质上更偏用户资产，而不是单线程资产

## Suggested Drizzle Schema Style

第一阶段推荐使用 `pgTable` + 独立 enums。

可运行骨架示例：

```ts
// src/db/schema/user-profiles.ts
import { pgTable, text, timestamp } from 'drizzle-orm/pg-core'

export const userProfiles = pgTable('user_profiles', {
  userId: text('user_id').primaryKey(),
  timezone: text('timezone').notNull().default('UTC'),
  locale: text('locale').notNull().default('en'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})
```

```ts
// src/db/schema/outcomes.ts
import { jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

export const outcomes = pgTable('outcomes', {
  id: uuid('id').defaultRandom().primaryKey(),
  threadId: uuid('thread_id').notNull(),
  type: text('type').notNull(),
  state: text('state').notNull(),
  persistence: text('persistence').notNull(),
  title: text('title').notNull(),
  summary: text('summary'),
  reason: text('reason'),
  payload: jsonb('payload').notNull(),
  isDocked: text('is_docked').notNull().default('false'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})
```

说明：

- 真正落地时 `is_docked` 应使用 `boolean`
- 这里示例重点是展示 schema 方向

## Migration Policy

第一阶段数据库迁移必须遵守：

- 只通过 `drizzle-kit` 生成迁移
- 禁止手写生产 schema 漂移
- 所有表和枚举先落 schema，再开发业务逻辑

推荐脚本：

```json
{
  "scripts": {
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:push": "drizzle-kit push"
  }
}
```

说明：

- 开发阶段可用 `db:push`
- 进入多人协作后应以 migration 为主

## MVP Non-Goals

本阶段 schema 明确不包含：

- 团队组织表
- 家庭成员共享表
- 通用 notification center 完整模型
- 向量 embedding 表
- 全站内容知识库表
- 通用 marketplace / plugins 表

这些都不是第一阶段视频服务 MVP 的必需对象。

## Review Checklist

提交评审时，应重点检查：

- `better-auth` schema 与业务 schema 是否已经清晰分层
- 线程、结果、动作是否被清晰拆开
- continue watching 是否被建模成用户资产而不是临时 UI 状态
- watch subscription 是否足够支持后续 scheduler
- memory summaries 是否足够轻，不会退化成聊天日志仓库
- entitlements 是否成功独立于支付 provider
- outcome payload 是否留出了异构空间，但 outcome type 是否仍被收敛

## Next Build Document

下一份建议继续写：

- `index-ai-build-02.md`

主题建议为：

- 核心 API contract 与 SSE 事件协议

## Related Build Documents

- [index-ai-build-02.md](/Users/ben/Documents/workspace/project/kanalabs/docs/index-ai-build-02.md)
  核心 API contract 与 SSE 事件协议。
