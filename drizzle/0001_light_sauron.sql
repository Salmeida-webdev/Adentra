CREATE TABLE `stage_history` (
	`id` text PRIMARY KEY NOT NULL,
	`application_id` text NOT NULL,
	`from_stage` text,
	`to_stage` text NOT NULL,
	`changed_by` text NOT NULL,
	`changed_by_name` text NOT NULL,
	`reason` text DEFAULT '' NOT NULL,
	`entered_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`application_id`) REFERENCES `applications`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `stage_history_application_idx` ON `stage_history` (`application_id`);--> statement-breakpoint
CREATE INDEX `stage_history_entered_idx` ON `stage_history` (`entered_at`);