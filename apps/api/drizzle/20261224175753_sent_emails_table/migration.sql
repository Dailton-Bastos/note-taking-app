CREATE TABLE "sent_emails" (
	"id" text PRIMARY KEY,
	"user_id" integer NOT NULL,
	"claimed_at" timestamp DEFAULT now() NOT NULL,
	"sent_at" timestamp
);
--> statement-breakpoint
CREATE INDEX "sent_emails_user_id_idx" ON "sent_emails" ("user_id");--> statement-breakpoint
CREATE INDEX "sent_emails_claimed_at_idx" ON "sent_emails" ("claimed_at");--> statement-breakpoint
ALTER TABLE "sent_emails" ADD CONSTRAINT "sent_emails_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;