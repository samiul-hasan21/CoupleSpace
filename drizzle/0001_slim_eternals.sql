CREATE TABLE `drawings` (
	`seq` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`uid` text NOT NULL,
	`author` integer NOT NULL,
	`ink` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `drawings_uid_unique` ON `drawings` (`uid`);--> statement-breakpoint
CREATE TABLE `pet` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text DEFAULT 'Mochi' NOT NULL,
	`species` text DEFAULT 'Bunny' NOT NULL,
	`fur` text DEFAULT 'Cream' NOT NULL,
	`hat` text DEFAULT 'None' NOT NULL,
	`room` text DEFAULT 'Peach' NOT NULL,
	`decor` text DEFAULT 'Plants' NOT NULL,
	`fed` integer DEFAULT 0 NOT NULL,
	`played` integer DEFAULT 0 NOT NULL,
	`feeder` integer,
	`player` integer
);
--> statement-breakpoint
CREATE TABLE `touches` (
	`who` integer PRIMARY KEY NOT NULL,
	`token` text NOT NULL,
	`updated` integer NOT NULL,
	`active` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `treats` (
	`id` text PRIMARY KEY NOT NULL,
	`who` integer NOT NULL,
	`day` text NOT NULL
);
