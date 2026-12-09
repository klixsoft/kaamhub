CREATE TYPE "public"."role_kind" AS ENUM('super_admin', 'member', 'freelancer', 'client');--> statement-breakpoint
CREATE TABLE "role" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"kind" "role_kind" NOT NULL,
	"permissions" text[] DEFAULT '{}' NOT NULL,
	"is_locked" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "role_name_unique" UNIQUE("name")
);
--> statement-breakpoint
DROP INDEX "user_role_idx";--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "role_id" uuid;--> statement-breakpoint
INSERT INTO "role" ("name", "description", "kind", "permissions", "is_locked") VALUES
	('Super Admin', 'Full access, including roles, email, the GitHub App and updates.', 'super_admin', '{}', true),
	('Admin', 'Runs the company day to day, with everything except system settings.', 'member', '{dashboard:view,people:read,people:write,letters:manage,time:read_all,clients:read,clients:write,projects:read_all,projects:create,projects:manage_all,repositories:link,finance:read,finance:write,settings:manage,github:manage,audit:read}', false),
	('HR', 'Manages people, their details and letters.', 'member', '{dashboard:view,people:read,people:write,clients:read,letters:manage}', false),
	('Project Manager', 'Starts projects and runs the ones they manage.', 'member', '{dashboard:view,people:read,clients:read,projects:create,repositories:link}', false),
	('Employee', 'Works on the projects they are added to.', 'member', '{dashboard:view}', false),
	('Freelancer', 'Works on the projects they are added to, with access that can expire.', 'freelancer', '{dashboard:view}', false),
	('Client', 'Uses the client portal to follow their projects and invoices.', 'client', '{}', true);--> statement-breakpoint
UPDATE "user" SET "role_id" = "role"."id" FROM "role" WHERE "role"."name" = CASE "user"."role"
	WHEN 'super_admin' THEN 'Super Admin'
	WHEN 'admin' THEN 'Admin'
	WHEN 'hr' THEN 'HR'
	WHEN 'project_manager' THEN 'Project Manager'
	WHEN 'employee' THEN 'Employee'
	WHEN 'freelancer' THEN 'Freelancer'
	WHEN 'client' THEN 'Client'
END;--> statement-breakpoint
ALTER TABLE "user" ALTER COLUMN "role_id" SET NOT NULL;--> statement-breakpoint
CREATE INDEX "role_kind_idx" ON "role" USING btree ("kind");--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_role_id_role_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."role"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "user_role_idx" ON "user" USING btree ("role_id");--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN "role";--> statement-breakpoint
DROP TYPE "public"."system_role";