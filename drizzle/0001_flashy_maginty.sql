ALTER TABLE "tanks" RENAME COLUMN "volume_liters" TO "length_cm";--> statement-breakpoint
ALTER TABLE "tanks" ADD COLUMN "width_cm" integer;--> statement-breakpoint
ALTER TABLE "tanks" ADD COLUMN "height_cm" integer;