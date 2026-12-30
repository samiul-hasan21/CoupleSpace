ALTER TABLE `drawings` ADD `room` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `entries` ADD `room` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `space` ADD `sender` text;--> statement-breakpoint
ALTER TABLE `space` ADD `invite` text;--> statement-breakpoint
ALTER TABLE `space` ADD `expires` integer;--> statement-breakpoint
ALTER TABLE `space` ADD `issued` integer;--> statement-breakpoint
CREATE UNIQUE INDEX `space_owner_unique` ON `space` (`owner`);--> statement-breakpoint
CREATE UNIQUE INDEX `space_invite_unique` ON `space` (`invite`);--> statement-breakpoint
CREATE UNIQUE INDEX `space_partner_unique` ON `space` (`partner`);--> statement-breakpoint
ALTER TABLE `treats` ADD `room` integer DEFAULT 1 NOT NULL;