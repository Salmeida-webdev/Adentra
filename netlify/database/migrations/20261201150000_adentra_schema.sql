-- Adentra schema migrated from the Sites D1 database.

CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"chatgpt_id" text NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"role" text DEFAULT 'admin' NOT NULL,
	"previous_role" text,
	"created_at" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE "vacancies" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"area" text NOT NULL,
	"manager" text NOT NULL,
	"description" text NOT NULL,
	"location" text DEFAULT 'Remoto · Brasil' NOT NULL,
	"work_mode" text DEFAULT 'Remoto' NOT NULL,
	"contract_type" text DEFAULT 'CLT' NOT NULL,
	"salary_min" integer DEFAULT 0 NOT NULL,
	"salary_max" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"requirements_json" text DEFAULT '[]' NOT NULL,
	"stages_json" text DEFAULT '[]' NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE "candidates" (
	"id" text PRIMARY KEY NOT NULL,
	"full_name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"city" text DEFAULT 'Brasil' NOT NULL,
	"current_role" text DEFAULT 'Profissional' NOT NULL,
	"experience_years" integer DEFAULT 0 NOT NULL,
	"skills_json" text DEFAULT '[]' NOT NULL,
	"experience_json" text DEFAULT '[]' NOT NULL,
	"education" text DEFAULT '' NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"avatar" text DEFAULT '' NOT NULL,
	"resume_key" text,
	"resume_name" text,
	"created_at" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE "applications" (
	"id" text PRIMARY KEY NOT NULL,
	"vacancy_id" text NOT NULL,
	"candidate_id" text NOT NULL,
	"stage" text DEFAULT 'received' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"suggestion_json" text DEFAULT '{}' NOT NULL,
	"assigned_to" text DEFAULT 'Equipe de recrutamento' NOT NULL,
	"submitted_at" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"stage_since" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"closure_reason" text,
	"closed_at" timestamptz,
	FOREIGN KEY ("vacancy_id") REFERENCES "vacancies"("id") ON UPDATE NO ACTION ON DELETE CASCADE,
	FOREIGN KEY ("candidate_id") REFERENCES "candidates"("id") ON UPDATE NO ACTION ON DELETE CASCADE
);

CREATE TABLE "stage_history" (
	"id" text PRIMARY KEY NOT NULL,
	"application_id" text NOT NULL,
	"from_stage" text,
	"to_stage" text NOT NULL,
	"changed_by" text NOT NULL,
	"changed_by_name" text NOT NULL,
	"reason" text DEFAULT '' NOT NULL,
	"entered_at" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON UPDATE NO ACTION ON DELETE CASCADE
);

CREATE TABLE "evaluations" (
	"id" text PRIMARY KEY NOT NULL,
	"application_id" text NOT NULL,
	"evaluator_id" text NOT NULL,
	"evaluator_name" text NOT NULL,
	"kind" text NOT NULL,
	"rating" integer DEFAULT 0 NOT NULL,
	"rubric_json" text DEFAULT '[]' NOT NULL,
	"comments" text NOT NULL,
	"created_at" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON UPDATE NO ACTION ON DELETE CASCADE
);

CREATE TABLE "interviews" (
	"id" text PRIMARY KEY NOT NULL,
	"application_id" text NOT NULL,
	"scheduled_at" timestamptz NOT NULL,
	"duration_minutes" integer DEFAULT 45 NOT NULL,
	"format" text DEFAULT 'Videochamada' NOT NULL,
	"participants_json" text DEFAULT '[]' NOT NULL,
	"agenda_json" text DEFAULT '[]' NOT NULL,
	"outcome" text DEFAULT 'Agendada' NOT NULL,
	"feedback" text DEFAULT '' NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON UPDATE NO ACTION ON DELETE CASCADE
);

CREATE TABLE "proposals" (
	"id" text PRIMARY KEY NOT NULL,
	"application_id" text NOT NULL,
	"salary" integer NOT NULL,
	"currency" text DEFAULT 'BRL' NOT NULL,
	"response_deadline" timestamptz NOT NULL,
	"status" text DEFAULT 'Em aprovação' NOT NULL,
	"benefits_json" text DEFAULT '[]' NOT NULL,
	"approver" text NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON UPDATE NO ACTION ON DELETE CASCADE
);

CREATE TABLE "communications" (
	"id" text PRIMARY KEY NOT NULL,
	"application_id" text NOT NULL,
	"template" text NOT NULL,
	"body" text NOT NULL,
	"channel" text DEFAULT 'Cópia manual' NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON UPDATE NO ACTION ON DELETE CASCADE
);

CREATE TABLE "audit_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"actor_id" text NOT NULL,
	"actor_name" text NOT NULL,
	"actor_role" text NOT NULL,
	"action" text NOT NULL,
	"entity" text NOT NULL,
	"entity_id" text NOT NULL,
	"details_json" text DEFAULT '{}' NOT NULL,
	"created_at" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE "settings" (
	"id" text PRIMARY KEY NOT NULL,
	"retention_days" integer DEFAULT 90 NOT NULL,
	"updated_by" text NOT NULL,
	"updated_at" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX "applications_vacancy_idx" ON "applications" ("vacancy_id");
CREATE INDEX "applications_stage_idx" ON "applications" ("stage");
CREATE UNIQUE INDEX "application_vacancy_candidate_unique" ON "applications" ("vacancy_id","candidate_id");
CREATE INDEX "audit_created_idx" ON "audit_logs" ("created_at");
CREATE INDEX "audit_entity_idx" ON "audit_logs" ("entity","entity_id");
CREATE UNIQUE INDEX "candidate_email_unique" ON "candidates" ("email");
CREATE INDEX "communications_application_idx" ON "communications" ("application_id");
CREATE INDEX "evaluations_application_idx" ON "evaluations" ("application_id");
CREATE INDEX "interviews_application_idx" ON "interviews" ("application_id");
CREATE INDEX "proposals_application_idx" ON "proposals" ("application_id");
CREATE UNIQUE INDEX "users_chatgpt_id_unique" ON "users" ("chatgpt_id");
CREATE UNIQUE INDEX "vacancies_slug_unique" ON "vacancies" ("slug");
CREATE INDEX "stage_history_application_idx" ON "stage_history" ("application_id");
CREATE INDEX "stage_history_entered_idx" ON "stage_history" ("entered_at");
