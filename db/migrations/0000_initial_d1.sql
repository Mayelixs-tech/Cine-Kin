CREATE TABLE `activations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`app_client_id` integer NOT NULL,
	`mac` text NOT NULL,
	`license_type` text NOT NULL,
	`credits_charged` integer DEFAULT 0 NOT NULL,
	`activated_by_type` text NOT NULL,
	`activated_by_reseller_id` integer,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `activations_app_client_idx` ON `activations` (`app_client_id`);--> statement-breakpoint
CREATE INDEX `activations_reseller_created_idx` ON `activations` (`activated_by_reseller_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `activations_created_at_idx` ON `activations` (`created_at`);--> statement-breakpoint
CREATE TABLE `app_clients` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`mac` text NOT NULL,
	`pin_hash` text,
	`claim_code_hash` text,
	`claim_code_expires_at` integer,
	`claimed_at` integer,
	`name` text,
	`email` text,
	`license_type` text,
	`activated_by_type` text,
	`activated_by_reseller_id` integer,
	`activated_at` integer,
	`expires_at` integer,
	`parental_control_pin_hash` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `app_clients_mac_unique` ON `app_clients` (`mac`);--> statement-breakpoint
CREATE UNIQUE INDEX `app_clients_email_unique` ON `app_clients` (`email`);--> statement-breakpoint
CREATE INDEX `app_clients_reseller_idx` ON `app_clients` (`activated_by_reseller_id`);--> statement-breakpoint
CREATE TABLE `customers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`phone` text NOT NULL,
	`device` text,
	`plan_id` text NOT NULL,
	`plan_name` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `customers_status_idx` ON `customers` (`status`);--> statement-breakpoint
CREATE TABLE `newsletter_subscribers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`email` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `newsletter_subscribers_email_unique` ON `newsletter_subscribers` (`email`);--> statement-breakpoint
CREATE TABLE `orders` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`customer_name` text NOT NULL,
	`customer_email` text NOT NULL,
	`customer_phone` text NOT NULL,
	`plan_id` text NOT NULL,
	`plan_name` text NOT NULL,
	`plan_type` text DEFAULT 'client' NOT NULL,
	`price` text NOT NULL,
	`device` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`activation_code` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `orders_status_idx` ON `orders` (`status`);--> statement-breakpoint
CREATE INDEX `orders_created_at_idx` ON `orders` (`created_at`);--> statement-breakpoint
CREATE TABLE `playlists` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`app_client_id` integer NOT NULL,
	`name` text NOT NULL,
	`format` text NOT NULL,
	`source` text NOT NULL,
	`m3u_url` text,
	`xtream_server_url` text,
	`xtream_username` text,
	`xtream_password` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `playlists_app_client_idx` ON `playlists` (`app_client_id`);--> statement-breakpoint
CREATE TABLE `rate_limit_counters` (
	`counter_key` text PRIMARY KEY NOT NULL,
	`hits` integer NOT NULL,
	`reset_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `rate_limit_reset_idx` ON `rate_limit_counters` (`reset_at`);--> statement-breakpoint
CREATE TABLE `reseller_credit_ledger` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`reseller_id` integer NOT NULL,
	`delta` integer NOT NULL,
	`balance_after` integer NOT NULL,
	`entry_type` text NOT NULL,
	`activation_id` integer,
	`actor_type` text NOT NULL,
	`actor_user_id` integer,
	`reason` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `credit_ledger_reseller_created_idx` ON `reseller_credit_ledger` (`reseller_id`,`created_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `credit_ledger_activation_unique` ON `reseller_credit_ledger` (`activation_id`);--> statement-breakpoint
CREATE TABLE `resellers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`contact` text,
	`username` text NOT NULL,
	`password_hash` text NOT NULL,
	`credits` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `resellers_username_unique` ON `resellers` (`username`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`union_id` text NOT NULL,
	`name` text,
	`email` text,
	`avatar` text,
	`role` text DEFAULT 'user' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`last_sign_in_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_union_id_unique` ON `users` (`union_id`);