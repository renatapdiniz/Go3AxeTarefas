import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, pgEnum, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Status enum para tarefas
export const taskStatusEnum = pgEnum("task_status", ["todo", "in_progress", "completed"]);

// Tabela de usuários
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;

// Tabela de empresas clientes (compartilhada entre todos os usuários)
export const companies = pgTable("companies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCompanySchema = createInsertSchema(companies).omit({
  id: true,
  createdAt: true,
});

export type Company = typeof companies.$inferSelect;
export type InsertCompany = z.infer<typeof insertCompanySchema>;

// Tabela de tarefas (vinculadas a usuários e empresas)
export const tasks = pgTable("tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  dueDate: timestamp("due_date"),
  status: taskStatusEnum("status").default("todo").notNull(),
  tags: text("tags").array().default(sql`ARRAY[]::text[]`).notNull(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  companyId: varchar("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  assignedToUserId: varchar("assigned_to_user_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index("tasks_user_id_idx").on(table.userId),
  companyIdIdx: index("tasks_company_id_idx").on(table.companyId),
  assignedToUserIdIdx: index("tasks_assigned_to_user_id_idx").on(table.assignedToUserId),
  statusIdx: index("tasks_status_idx").on(table.status),
}));

export const insertTaskSchema = createInsertSchema(tasks, {
  title: z.string().min(1, "Título é obrigatório"),
  description: z.string().optional(),
  dueDate: z.string().optional().transform((val) => val ? new Date(val) : undefined),
  status: z.enum(["todo", "in_progress", "completed"]).default("todo"),
  tags: z.array(z.string()).default([]),
  companyId: z.string().min(1, "Empresa é obrigatória"),
  assignedToUserId: z.string().optional(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  userId: true,
});

export const updateTaskSchema = insertTaskSchema.partial();

export type Task = typeof tasks.$inferSelect;
export type TaskWithCompany = Task & { company: Company };
export type TaskWithDetails = Task & { 
  company: Company;
  assignedTo: User | null;
  creator: User;
};
export type InsertTask = z.infer<typeof insertTaskSchema>;
export type UpdateTask = z.infer<typeof updateTaskSchema>;

// Dashboard metrics types
export type DashboardMetrics = {
  tasksByStatus: {
    todo: number;
    in_progress: number;
    completed: number;
  };
  tasksByUser: Array<{
    userId: string;
    count: number;
  }>;
  tasksByCompany: Array<{
    companyId: string;
    companyName: string;
    count: number;
  }>;
};
