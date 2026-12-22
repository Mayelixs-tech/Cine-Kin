CREATE TABLE `newsletter_subscribers` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`email` varchar(320) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `newsletter_subscribers_id` PRIMARY KEY(`id`),
	CONSTRAINT `newsletter_subscribers_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE INDEX `activations_app_client_idx` ON `activations` (`app_client_id`);--> statement-breakpoint
CREATE INDEX `activations_reseller_created_idx` ON `activations` (`activated_by_reseller_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `activations_created_at_idx` ON `activations` (`created_at`);--> statement-breakpoint
CREATE INDEX `app_clients_reseller_idx` ON `app_clients` (`activated_by_reseller_id`);--> statement-breakpoint
CREATE INDEX `customers_status_idx` ON `customers` (`status`);--> statement-breakpoint
CREATE INDEX `orders_status_idx` ON `orders` (`status`);--> statement-breakpoint
CREATE INDEX `orders_created_at_idx` ON `orders` (`createdAt`);--> statement-breakpoint
CREATE INDEX `playlists_app_client_idx` ON `playlists` (`app_client_id`);