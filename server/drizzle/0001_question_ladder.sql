CREATE TABLE "parent_questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"parent_id" uuid NOT NULL,
	"question_id" uuid NOT NULL,
	"status" text DEFAULT 'current' NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "parent_questions_parent_question_unique" UNIQUE("parent_id","question_id"),
	CONSTRAINT "parent_questions_status_check" CHECK ("parent_questions"."status" IN ('current', 'talked', 'skipped'))
);
--> statement-breakpoint
CREATE TABLE "question_translations" (
	"question_id" uuid NOT NULL,
	"language" text NOT NULL,
	"text" text NOT NULL,
	"audio_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "question_translations_question_id_language_pk" PRIMARY KEY("question_id","language")
);
--> statement-breakpoint
CREATE TABLE "questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"level" smallint NOT NULL,
	"theme" text NOT NULL,
	"text_en" text NOT NULL,
	"audience" text DEFAULT 'any' NOT NULL,
	"sort_order" smallint DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "questions_slug_unique" UNIQUE("slug"),
	CONSTRAINT "questions_level_check" CHECK ("questions"."level" BETWEEN 1 AND 4),
	CONSTRAINT "questions_audience_check" CHECK ("questions"."audience" IN ('any', 'parent', 'grandparent'))
);
--> statement-breakpoint
ALTER TABLE "parent_questions" ADD CONSTRAINT "parent_questions_parent_id_parents_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."parents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parent_questions" ADD CONSTRAINT "parent_questions_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_translations" ADD CONSTRAINT "question_translations_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "parent_questions_one_current_idx" ON "parent_questions" USING btree ("parent_id") WHERE "parent_questions"."status" = 'current';