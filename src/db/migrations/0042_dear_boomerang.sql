ALTER TABLE "api_credentials" ADD COLUMN "transcription_style" varchar(32);--> statement-breakpoint
ALTER TABLE "api_credentials" ADD COLUMN "transcription_model" varchar(100);--> statement-breakpoint
ALTER TABLE "api_credentials" ADD COLUMN "enhancement_model" varchar(100);