CREATE TABLE `payments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`order_id` integer NOT NULL,
	`provider` text DEFAULT 'cinetpay' NOT NULL,
	`merchant_transaction_id` text NOT NULL,
	`provider_transaction_id` text,
	`payment_token` text,
	`notify_token` text,
	`payment_url` text,
	`amount` integer NOT NULL,
	`currency` text DEFAULT 'USD' NOT NULL,
	`status` text DEFAULT 'initiated' NOT NULL,
	`provider_status` text,
	`provider_code` integer,
	`paid_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `payments_merchant_transaction_id_unique` ON `payments` (`merchant_transaction_id`);--> statement-breakpoint
CREATE INDEX `payments_order_id_idx` ON `payments` (`order_id`);--> statement-breakpoint
CREATE INDEX `payments_provider_tx_idx` ON `payments` (`provider_transaction_id`);--> statement-breakpoint
CREATE INDEX `payments_status_idx` ON `payments` (`status`);