ALTER TABLE "ai_enhancements" DROP CONSTRAINT "ai_enhancements_recording_id_user_id_unique";--> statement-breakpoint
ALTER TABLE "ai_enhancements" ADD COLUMN "prompt_id" varchar(100) DEFAULT 'general' NOT NULL;--> statement-breakpoint
ALTER TABLE "ai_enhancements" ADD COLUMN "title" text;--> statement-breakpoint
ALTER TABLE "ai_enhancements" ADD COLUMN "updated_at" timestamp DEFAULT now() NOT NULL;--> statement-breakpoint
CREATE INDEX "ai_enhancements_recording_user_idx" ON "ai_enhancements" USING btree ("recording_id","user_id");--> statement-breakpoint
ALTER TABLE "ai_enhancements" ADD CONSTRAINT "ai_enhancements_recording_user_prompt_unique" UNIQUE("recording_id","user_id","prompt_id");