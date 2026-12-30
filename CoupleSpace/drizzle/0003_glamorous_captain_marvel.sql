CREATE TABLE `login_sessions` (
	`key` text PRIMARY KEY NOT NULL,
	`uid` text NOT NULL,
	`email` text NOT NULL,
	`expires` integer NOT NULL
);
