CREATE TABLE `entries` (
	`id` text PRIMARY KEY NOT NULL,
	`author` integer NOT NULL,
	`kind` text NOT NULL,
	`day` text NOT NULL,
	`title` text NOT NULL,
	`body` text NOT NULL,
	`done` integer DEFAULT 0 NOT NULL,
	`size` integer DEFAULT 0 NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `space` (
	`id` integer PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`partner` text,
	`email` text,
	`first` text,
	`second` text,
	`since` text
);
