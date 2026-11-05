ALTER TABLE `bookings` ADD `barber` text;--> statement-breakpoint
ALTER TABLE `bookings` ADD `barberName` text;--> statement-breakpoint
ALTER TABLE `users` ADD `role` text DEFAULT 'customer' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `active` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `photoKey` text;--> statement-breakpoint
ALTER TABLE `users` ADD `photoPreset` text;