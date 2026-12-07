CREATE TABLE IF NOT EXISTS "plan_log" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "plan_log_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"applied_at" timestamp with time zone DEFAULT now() NOT NULL,
	"operations" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "shift" ALTER COLUMN "staff_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "station" ADD COLUMN "priority" integer DEFAULT 3 NOT NULL;