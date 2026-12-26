ALTER TABLE "parent_questions" ADD COLUMN "because" text;--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "embedding" jsonb;