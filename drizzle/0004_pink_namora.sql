CREATE TABLE `student_registrations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`request_id` text NOT NULL,
	`student` text NOT NULL,
	`age` integer NOT NULL,
	`grade` text NOT NULL,
	`guardian` text NOT NULL,
	`phone` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`created_by` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `student_registrations_request_id_unique` ON `student_registrations` (`request_id`);