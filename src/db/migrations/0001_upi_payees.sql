CREATE TABLE `upi_payees` (
	`upi_id` text PRIMARY KEY NOT NULL,
	`name` text,
	`category_id` integer,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action
);
