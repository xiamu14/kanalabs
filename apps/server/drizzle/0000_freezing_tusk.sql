CREATE TYPE "public"."action_status" AS ENUM('available', 'executed', 'disabled', 'expired');--> statement-breakpoint
CREATE TYPE "public"."entitlement_source" AS ENUM('system', 'polar', 'stripe', 'apple_iap', 'google_play');--> statement-breakpoint
CREATE TYPE "public"."memory_kind" AS ENUM('preference', 'state', 'delegation');--> statement-breakpoint
CREATE TYPE "public"."message_role" AS ENUM('user');--> statement-breakpoint
CREATE TYPE "public"."outcome_action_type" AS ENUM('video.play', 'video.choose-option', 'video.continue-playback', 'video.watch-enable');--> statement-breakpoint
CREATE TYPE "public"."outcome_persistence" AS ENUM('immediate', 'short_lived', 'ongoing');--> statement-breakpoint
CREATE TYPE "public"."outcome_state" AS ENUM('inform', 'suggest', 'prepare', 'execute', 'confirm');--> statement-breakpoint
CREATE TYPE "public"."outcome_type" AS ENUM('system.message', 'video.recommendation', 'video.options', 'video.playback', 'video.continue', 'video.watch');--> statement-breakpoint
CREATE TYPE "public"."thread_priority" AS ENUM('primary', 'secondary', 'queued', 'silent');--> statement-breakpoint
CREATE TYPE "public"."thread_status" AS ENUM('active', 'docked', 'waiting_user', 'waiting_system', 'resolved');--> statement-breakpoint
CREATE TYPE "public"."watch_status" AS ENUM('active', 'paused', 'resolved');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"account_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"token" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"name" text,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "billing_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider" text NOT NULL,
	"event_type" text NOT NULL,
	"external_event_id" text NOT NULL,
	"user_id" text,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "entitlements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"key" text NOT NULL,
	"value" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"source" "entitlement_source" DEFAULT 'system' NOT NULL,
	"starts_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "memory_summaries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"kind" "memory_kind" NOT NULL,
	"key" text NOT NULL,
	"summary" text NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"confidence" double precision DEFAULT 0 NOT NULL,
	"last_confirmed_at" timestamp with time zone,
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "outcome_actions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"thread_id" uuid NOT NULL,
	"outcome_id" uuid NOT NULL,
	"type" "outcome_action_type" NOT NULL,
	"label" text NOT NULL,
	"status" "action_status" DEFAULT 'available' NOT NULL,
	"requires_confirmation" boolean DEFAULT false NOT NULL,
	"input_payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"executed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "outcomes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"thread_id" uuid NOT NULL,
	"type" "outcome_type" NOT NULL,
	"state" "outcome_state" NOT NULL,
	"persistence" "outcome_persistence" NOT NULL,
	"title" text NOT NULL,
	"summary" text,
	"reason" text,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"is_docked" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "thread_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"thread_id" uuid NOT NULL,
	"role" "message_role" DEFAULT 'user' NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "threads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"status" "thread_status" DEFAULT 'active' NOT NULL,
	"priority" "thread_priority" DEFAULT 'primary' NOT NULL,
	"current_outcome_id" uuid,
	"snoozed_until" timestamp with time zone,
	"docked_at" timestamp with time zone,
	"resolved_at" timestamp with time zone,
	"last_activity_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_profiles" (
	"user_id" text PRIMARY KEY NOT NULL,
	"timezone" text DEFAULT 'UTC' NOT NULL,
	"locale" text DEFAULT 'en' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "video_continue_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"thread_id" uuid,
	"source_id" text NOT NULL,
	"video_key" text NOT NULL,
	"title" text NOT NULL,
	"series_key" text,
	"poster_url" text,
	"playback_url" text NOT NULL,
	"source_payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"position_seconds" integer DEFAULT 0 NOT NULL,
	"duration_seconds" integer,
	"last_watched_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "video_watch_subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"thread_id" uuid,
	"source_id" text NOT NULL,
	"series_key" text NOT NULL,
	"title" text NOT NULL,
	"status" "watch_status" DEFAULT 'active' NOT NULL,
	"last_checked_at" timestamp with time zone,
	"last_seen_version" text,
	"last_match_payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "billing_events_provider_external_event_idx" ON "billing_events" USING btree ("provider","external_event_id");--> statement-breakpoint
CREATE INDEX "billing_events_user_received_at_idx" ON "billing_events" USING btree ("user_id","received_at");--> statement-breakpoint
CREATE INDEX "entitlements_user_key_idx" ON "entitlements" USING btree ("user_id","key");--> statement-breakpoint
CREATE INDEX "entitlements_user_expires_at_idx" ON "entitlements" USING btree ("user_id","expires_at");--> statement-breakpoint
CREATE INDEX "memory_summaries_user_kind_updated_at_idx" ON "memory_summaries" USING btree ("user_id","kind","updated_at");--> statement-breakpoint
CREATE INDEX "memory_summaries_user_key_idx" ON "memory_summaries" USING btree ("user_id","key");--> statement-breakpoint
CREATE INDEX "memory_summaries_expires_at_idx" ON "memory_summaries" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "outcome_actions_outcome_created_at_idx" ON "outcome_actions" USING btree ("outcome_id","created_at");--> statement-breakpoint
CREATE INDEX "outcome_actions_thread_status_created_at_idx" ON "outcome_actions" USING btree ("thread_id","status","created_at");--> statement-breakpoint
CREATE INDEX "outcomes_thread_created_at_idx" ON "outcomes" USING btree ("thread_id","created_at");--> statement-breakpoint
CREATE INDEX "outcomes_thread_docked_updated_at_idx" ON "outcomes" USING btree ("thread_id","is_docked","updated_at");--> statement-breakpoint
CREATE INDEX "outcomes_type_created_at_idx" ON "outcomes" USING btree ("type","created_at");--> statement-breakpoint
CREATE INDEX "thread_messages_thread_created_at_idx" ON "thread_messages" USING btree ("thread_id","created_at");--> statement-breakpoint
CREATE INDEX "threads_user_last_activity_idx" ON "threads" USING btree ("user_id","last_activity_at");--> statement-breakpoint
CREATE INDEX "threads_user_status_last_activity_idx" ON "threads" USING btree ("user_id","status","last_activity_at");--> statement-breakpoint
CREATE INDEX "video_continue_sessions_user_last_watched_at_idx" ON "video_continue_sessions" USING btree ("user_id","last_watched_at");--> statement-breakpoint
CREATE UNIQUE INDEX "video_continue_sessions_user_video_key_uidx" ON "video_continue_sessions" USING btree ("user_id","video_key");--> statement-breakpoint
CREATE INDEX "video_watch_subscriptions_user_status_updated_at_idx" ON "video_watch_subscriptions" USING btree ("user_id","status","updated_at");--> statement-breakpoint
CREATE INDEX "video_watch_subscriptions_status_last_checked_at_idx" ON "video_watch_subscriptions" USING btree ("status","last_checked_at");--> statement-breakpoint
CREATE UNIQUE INDEX "video_watch_subscriptions_user_series_key_uidx" ON "video_watch_subscriptions" USING btree ("user_id","series_key");