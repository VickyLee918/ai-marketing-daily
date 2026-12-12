CREATE TABLE `bookmarks` (
	`user_id` text NOT NULL,
	`article_id` text NOT NULL,
	PRIMARY KEY(`user_id`, `article_id`)
);
--> statement-breakpoint
CREATE TABLE `digests` (
	`date` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`updated_at` text NOT NULL
);
