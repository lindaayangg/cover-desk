CREATE TYPE "public"."day_type" AS ENUM('weekday', 'weekend');--> statement-breakpoint
CREATE TYPE "public"."employment_type" AS ENUM('full_time', 'part_time', 'casual', 'student');--> statement-breakpoint
CREATE TYPE "public"."leave_type" AS ENUM('vacation', 'unpaid_sick', 'paid_sick', 'bereavement', 'off', 'other');--> statement-breakpoint
CREATE TYPE "public"."open_days" AS ENUM('all', 'weekdays');--> statement-breakpoint
CREATE TYPE "public"."station_status" AS ENUM('qualified', 'excluded');--> statement-breakpoint
CREATE TABLE "leave" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "leave_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"staff_id" integer NOT NULL,
	"type" "leave_type" NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	CONSTRAINT "leave_dates_ordered" CHECK ("leave"."end_date" >= "leave"."start_date")
);
--> statement-breakpoint
CREATE TABLE "shift" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "shift_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"shift_type_id" integer NOT NULL,
	"staff_id" integer NOT NULL,
	"start_date" date NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shift_type" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "shift_type_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"code" text NOT NULL,
	"station_code" text NOT NULL,
	"day_type" "day_type" NOT NULL,
	"start_time" time NOT NULL,
	"length_minutes" integer NOT NULL,
	"breaks" jsonb DEFAULT '[]'::jsonb NOT NULL,
	CONSTRAINT "shift_type_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "staff" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "staff_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"employment_type" "employment_type" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff_station" (
	"staff_id" integer NOT NULL,
	"station_code" text NOT NULL,
	"status" "station_status" NOT NULL,
	CONSTRAINT "staff_station_staff_id_station_code_pk" PRIMARY KEY("staff_id","station_code")
);
--> statement-breakpoint
CREATE TABLE "station" (
	"code" text PRIMARY KEY NOT NULL,
	"open_days" "open_days" NOT NULL
);
--> statement-breakpoint
ALTER TABLE "leave" ADD CONSTRAINT "leave_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shift" ADD CONSTRAINT "shift_shift_type_id_shift_type_id_fk" FOREIGN KEY ("shift_type_id") REFERENCES "public"."shift_type"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shift" ADD CONSTRAINT "shift_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shift_type" ADD CONSTRAINT "shift_type_station_code_station_code_fk" FOREIGN KEY ("station_code") REFERENCES "public"."station"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_station" ADD CONSTRAINT "staff_station_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_station" ADD CONSTRAINT "staff_station_station_code_station_code_fk" FOREIGN KEY ("station_code") REFERENCES "public"."station"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "leave_staff_id_start_date_end_date_index" ON "leave" USING btree ("staff_id","start_date","end_date");--> statement-breakpoint
CREATE INDEX "shift_staff_id_start_date_index" ON "shift" USING btree ("staff_id","start_date");--> statement-breakpoint
CREATE INDEX "shift_start_date_index" ON "shift" USING btree ("start_date");--> statement-breakpoint
CREATE INDEX "shift_type_station_code_index" ON "shift_type" USING btree ("station_code");--> statement-breakpoint
CREATE INDEX "staff_station_station_code_index" ON "staff_station" USING btree ("station_code");