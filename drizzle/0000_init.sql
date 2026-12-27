CREATE TABLE `estates` (`slug` text PRIMARY KEY NOT NULL,`name` text NOT NULL,`area` text NOT NULL,`kind` text NOT NULL,`tagline` text NOT NULL,`blurb` text NOT NULL,`from_price` integer NOT NULL,`units` text NOT NULL,`features` text NOT NULL,`distances` text NOT NULL,`status` text NOT NULL,`order` integer NOT NULL);
--> statement-breakpoint
CREATE TABLE `agents` (`id` text PRIMARY KEY NOT NULL,`name` text NOT NULL,`phone` text NOT NULL,`email` text NOT NULL,`role` text NOT NULL,`available` integer DEFAULT 1 NOT NULL,`order` integer NOT NULL);
--> statement-breakpoint
CREATE TABLE `leads` (`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,`name` text NOT NULL,`email` text,`phone` text NOT NULL,`estate` text NOT NULL,`unit` text,`budget` text NOT NULL,`timeline` text NOT NULL,`payment` text NOT NULL,`wants_inspection` integer DEFAULT 0 NOT NULL,`message` text DEFAULT '' NOT NULL,`source` text NOT NULL,`utm` text DEFAULT '{}' NOT NULL,`score` integer NOT NULL,`score_parts` text NOT NULL,`grade` text NOT NULL,`agent_id` text,`moves` integer DEFAULT 0 NOT NULL,`first_call_at` text,`opted_out` integer DEFAULT 0 NOT NULL,`hubspot_contact_id` text,`origin` text NOT NULL,`enquiries` integer DEFAULT 1 NOT NULL,`created_at` text NOT NULL,`updated_at` text NOT NULL);
--> statement-breakpoint
CREATE INDEX `leads_email` ON `leads` (`email`);
--> statement-breakpoint
CREATE INDEX `leads_phone` ON `leads` (`phone`);
--> statement-breakpoint
CREATE TABLE `deals` (`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,`lead_id` integer NOT NULL,`estate` text NOT NULL,`stage` text NOT NULL,`amount` integer NOT NULL,`plan` text NOT NULL,`lost_reason` text,`hubspot_deal_id` text,`stage_changed_at` text NOT NULL,`created_at` text NOT NULL,`closed_at` text);
--> statement-breakpoint
CREATE TABLE `activities` (`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,`lead_id` integer NOT NULL,`kind` text NOT NULL,`by` text NOT NULL,`note` text DEFAULT '' NOT NULL,`at` text NOT NULL);
--> statement-breakpoint
CREATE INDEX `activities_lead` ON `activities` (`lead_id`);
--> statement-breakpoint
CREATE TABLE `timers` (`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,`lead_id` integer NOT NULL,`rule` text NOT NULL,`due_at` text NOT NULL,`done_at` text);
--> statement-breakpoint
CREATE TABLE `enrolments` (`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,`lead_id` integer NOT NULL,`sequence` text NOT NULL,`step` integer DEFAULT 0 NOT NULL,`next_at` text,`stopped_reason` text);
--> statement-breakpoint
CREATE TABLE `messages` (`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,`lead_id` integer NOT NULL,`channel` text NOT NULL,`template` text NOT NULL,`subject` text DEFAULT '' NOT NULL,`body` text NOT NULL,`to` text NOT NULL,`status` text NOT NULL,`at` text NOT NULL);
--> statement-breakpoint
CREATE TABLE `slots` (`id` text PRIMARY KEY NOT NULL,`capacity` integer DEFAULT 8 NOT NULL);
--> statement-breakpoint
CREATE TABLE `inspections` (`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,`lead_id` integer NOT NULL,`deal_id` integer NOT NULL,`estate` text NOT NULL,`at` text NOT NULL,`guests` integer DEFAULT 1 NOT NULL,`status` text NOT NULL);
--> statement-breakpoint
CREATE TABLE `hubspot_sync` (`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,`op` text NOT NULL,`lead_id` integer,`payload` text DEFAULT '{}' NOT NULL,`status` text NOT NULL,`attempts` integer DEFAULT 0 NOT NULL,`next_try` text,`http_status` integer,`hubspot_id` text,`ms` real,`error` text,`at` text NOT NULL);
--> statement-breakpoint
CREATE TABLE `settings` (`key` text PRIMARY KEY NOT NULL,`value` text NOT NULL);
--> statement-breakpoint
CREATE TABLE `audit_log` (`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,`actor` text NOT NULL,`area` text NOT NULL,`action` text NOT NULL,`detail` text DEFAULT '' NOT NULL,`at` text NOT NULL);
