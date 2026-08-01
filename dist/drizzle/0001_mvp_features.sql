ALTER TABLE `conversations` ADD `system_prompt` text;
--> statement-breakpoint
ALTER TABLE `conversations` ADD `temperature` real;
--> statement-breakpoint
ALTER TABLE `conversations` ADD `max_tokens` integer;
--> statement-breakpoint
ALTER TABLE `messages` ADD `prompt_tokens` integer;
--> statement-breakpoint
ALTER TABLE `messages` ADD `completion_tokens` integer;
--> statement-breakpoint
ALTER TABLE `messages` ADD `total_tokens` integer;
--> statement-breakpoint
ALTER TABLE `messages` ADD `cost_usd` real;
