CREATE TABLE "recording_ask_conversations" (
	"id" text PRIMARY KEY NOT NULL,
	"recording_id" text NOT NULL,
	"user_id" text NOT NULL,
	"messages" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "recording_ask_conversations_recording_user_unique" UNIQUE("recording_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "recording_ask_conversations" ADD CONSTRAINT "recording_ask_conversations_recording_id_recordings_id_fk" FOREIGN KEY ("recording_id") REFERENCES "public"."recordings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recording_ask_conversations" ADD CONSTRAINT "recording_ask_conversations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "recording_ask_conversations_user_id_idx" ON "recording_ask_conversations" USING btree ("user_id");