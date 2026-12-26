ALTER TABLE "call_sessions" DROP CONSTRAINT "call_sessions_forecast_check";--> statement-breakpoint
ALTER TABLE "call_sessions" ALTER COLUMN "forecast_awkward" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "call_sessions" ALTER COLUMN "forecast_joy" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "call_sessions" ADD CONSTRAINT "call_sessions_forecast_check" CHECK (("call_sessions"."forecast_awkward" IS NULL OR "call_sessions"."forecast_awkward" BETWEEN 1 AND 10) AND ("call_sessions"."forecast_joy" IS NULL OR "call_sessions"."forecast_joy" BETWEEN 1 AND 10));