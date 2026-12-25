ALTER TABLE "question_translations" ADD COLUMN "addressee" text DEFAULT 'any' NOT NULL;--> statement-breakpoint
ALTER TABLE "question_translations" DROP CONSTRAINT "question_translations_question_id_language_pk";--> statement-breakpoint
ALTER TABLE "question_translations" ADD CONSTRAINT "question_translations_question_id_language_addressee_pk" PRIMARY KEY("question_id","language","addressee");--> statement-breakpoint
ALTER TABLE "question_translations" ADD CONSTRAINT "question_translations_addressee_check" CHECK ("question_translations"."addressee" IN ('female', 'male', 'any'));
