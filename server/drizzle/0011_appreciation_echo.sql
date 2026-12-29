ALTER TABLE "kahaani_calls" ADD COLUMN "echo_call_id" uuid;--> statement-breakpoint
ALTER TABLE "kahaani_calls" ADD COLUMN "echo" text;--> statement-breakpoint
ALTER TABLE "kahaani_calls" ADD CONSTRAINT "kahaani_calls_echo_call_id_call_sessions_id_fk" FOREIGN KEY ("echo_call_id") REFERENCES "public"."call_sessions"("id") ON DELETE set null ON UPDATE no action;