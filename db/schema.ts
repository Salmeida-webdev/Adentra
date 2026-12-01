import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const now = sql`CURRENT_TIMESTAMP`;

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  chatgptId: text("chatgpt_id").notNull().unique(),
  email: text("email").notNull(),
  name: text("name").notNull(),
  role: text("role").notNull().default("admin"),
  previousRole: text("previous_role"),
  createdAt: text("created_at").notNull().default(now),
  updatedAt: text("updated_at").notNull().default(now),
});

export const vacancies = sqliteTable("vacancies", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  area: text("area").notNull(),
  manager: text("manager").notNull(),
  description: text("description").notNull(),
  location: text("location").notNull().default("Remoto · Brasil"),
  workMode: text("work_mode").notNull().default("Remoto"),
  contractType: text("contract_type").notNull().default("CLT"),
  salaryMin: integer("salary_min").notNull().default(0),
  salaryMax: integer("salary_max").notNull().default(0),
  status: text("status").notNull().default("open"),
  requirementsJson: text("requirements_json").notNull().default("[]"),
  stagesJson: text("stages_json").notNull().default("[]"),
  createdBy: text("created_by").notNull(),
  createdAt: text("created_at").notNull().default(now),
  updatedAt: text("updated_at").notNull().default(now),
});

export const candidates = sqliteTable("candidates", {
  id: text("id").primaryKey(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull().default(""),
  city: text("city").notNull().default("Brasil"),
  currentRole: text("current_role").notNull().default("Profissional"),
  experienceYears: integer("experience_years").notNull().default(0),
  skillsJson: text("skills_json").notNull().default("[]"),
  experienceJson: text("experience_json").notNull().default("[]"),
  education: text("education").notNull().default(""),
  summary: text("summary").notNull().default(""),
  avatar: text("avatar").notNull().default(""),
  resumeKey: text("resume_key"),
  resumeName: text("resume_name"),
  createdAt: text("created_at").notNull().default(now),
  updatedAt: text("updated_at").notNull().default(now),
}, (table) => [uniqueIndex("candidate_email_unique").on(table.email)]);

export const applications = sqliteTable("applications", {
  id: text("id").primaryKey(),
  vacancyId: text("vacancy_id").notNull().references(() => vacancies.id, { onDelete: "cascade" }),
  candidateId: text("candidate_id").notNull().references(() => candidates.id, { onDelete: "cascade" }),
  stage: text("stage").notNull().default("received"),
  status: text("status").notNull().default("active"),
  suggestionJson: text("suggestion_json").notNull().default("{}"),
  assignedTo: text("assigned_to").notNull().default("Equipe de recrutamento"),
  submittedAt: text("submitted_at").notNull().default(now),
  stageSince: text("stage_since").notNull().default(now),
  updatedAt: text("updated_at").notNull().default(now),
  closureReason: text("closure_reason"),
  closedAt: text("closed_at"),
}, (table) => [
  index("applications_vacancy_idx").on(table.vacancyId),
  index("applications_stage_idx").on(table.stage),
  uniqueIndex("application_vacancy_candidate_unique").on(table.vacancyId, table.candidateId),
]);

export const stageHistory = sqliteTable("stage_history", {
  id: text("id").primaryKey(),
  applicationId: text("application_id").notNull().references(() => applications.id, { onDelete: "cascade" }),
  fromStage: text("from_stage"),
  toStage: text("to_stage").notNull(),
  changedBy: text("changed_by").notNull(),
  changedByName: text("changed_by_name").notNull(),
  reason: text("reason").notNull().default(""),
  enteredAt: text("entered_at").notNull().default(now),
}, (table) => [index("stage_history_application_idx").on(table.applicationId), index("stage_history_entered_idx").on(table.enteredAt)]);

export const evaluations = sqliteTable("evaluations", {
  id: text("id").primaryKey(),
  applicationId: text("application_id").notNull().references(() => applications.id, { onDelete: "cascade" }),
  evaluatorId: text("evaluator_id").notNull(),
  evaluatorName: text("evaluator_name").notNull(),
  kind: text("kind").notNull(),
  rating: integer("rating").notNull().default(0),
  rubricJson: text("rubric_json").notNull().default("[]"),
  comments: text("comments").notNull(),
  createdAt: text("created_at").notNull().default(now),
}, (table) => [index("evaluations_application_idx").on(table.applicationId)]);

export const interviews = sqliteTable("interviews", {
  id: text("id").primaryKey(),
  applicationId: text("application_id").notNull().references(() => applications.id, { onDelete: "cascade" }),
  scheduledAt: text("scheduled_at").notNull(),
  durationMinutes: integer("duration_minutes").notNull().default(45),
  format: text("format").notNull().default("Videochamada"),
  participantsJson: text("participants_json").notNull().default("[]"),
  agendaJson: text("agenda_json").notNull().default("[]"),
  outcome: text("outcome").notNull().default("Agendada"),
  feedback: text("feedback").notNull().default(""),
  createdBy: text("created_by").notNull(),
  createdAt: text("created_at").notNull().default(now),
}, (table) => [index("interviews_application_idx").on(table.applicationId)]);

export const proposals = sqliteTable("proposals", {
  id: text("id").primaryKey(),
  applicationId: text("application_id").notNull().references(() => applications.id, { onDelete: "cascade" }),
  salary: integer("salary").notNull(),
  currency: text("currency").notNull().default("BRL"),
  responseDeadline: text("response_deadline").notNull(),
  status: text("status").notNull().default("Em aprovação"),
  benefitsJson: text("benefits_json").notNull().default("[]"),
  approver: text("approver").notNull(),
  notes: text("notes").notNull().default(""),
  createdBy: text("created_by").notNull(),
  createdAt: text("created_at").notNull().default(now),
  updatedAt: text("updated_at").notNull().default(now),
}, (table) => [index("proposals_application_idx").on(table.applicationId)]);

export const communications = sqliteTable("communications", {
  id: text("id").primaryKey(),
  applicationId: text("application_id").notNull().references(() => applications.id, { onDelete: "cascade" }),
  template: text("template").notNull(),
  body: text("body").notNull(),
  channel: text("channel").notNull().default("Cópia manual"),
  createdBy: text("created_by").notNull(),
  createdAt: text("created_at").notNull().default(now),
}, (table) => [index("communications_application_idx").on(table.applicationId)]);

export const auditLogs = sqliteTable("audit_logs", {
  id: text("id").primaryKey(),
  actorId: text("actor_id").notNull(),
  actorName: text("actor_name").notNull(),
  actorRole: text("actor_role").notNull(),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: text("entity_id").notNull(),
  detailsJson: text("details_json").notNull().default("{}"),
  createdAt: text("created_at").notNull().default(now),
}, (table) => [index("audit_created_idx").on(table.createdAt), index("audit_entity_idx").on(table.entity, table.entityId)]);

export const settings = sqliteTable("settings", {
  id: text("id").primaryKey(),
  retentionDays: integer("retention_days").notNull().default(90),
  updatedBy: text("updated_by").notNull(),
  updatedAt: text("updated_at").notNull().default(now),
});
