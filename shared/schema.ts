import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, pgEnum, index, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Status enum para tarefas
export const taskStatusEnum = pgEnum("task_status", ["todo", "in_progress", "completed"]);

// Notification type enum
export const notificationTypeEnum = pgEnum("notification_type", ["task_assigned", "task_commented", "task_status_changed"]);

// User role enum
export const userRoleEnum = pgEnum("user_role", ["admin", "member"]);

// User status enum (para aprovação de admin)
export const userStatusEnum = pgEnum("user_status", ["pending_approval", "approved", "rejected"]);

// Session storage table (Replit Auth requirement)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Tabela de usuários (autenticação local com email + senha)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique().notNull(),
  password: text("password").notNull(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  avatar: text("avatar"),
  role: userRoleEnum("role").default("member").notNull(),
  status: userStatusEnum("status").default("pending_approval").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users, {
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "Senha deve ter no mínimo 6 caracteres"),
  firstName: z.string().min(1, "Nome é obrigatório"),
  lastName: z.string().min(1, "Sobrenome é obrigatório"),
  avatar: z.union([
    z.string().url("URL inválida"),
    z.string().startsWith("data:image/", "Deve ser uma URL ou imagem válida"),
    z.literal(""),
  ]).optional(),
  role: z.enum(["admin", "member"]).default("member"),
  status: z.enum(["pending_approval", "approved", "rejected"]).default("pending_approval"),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateUserSchema = insertUserSchema.partial();

// Schema for users updating their own profile (excludes role, status, and password)
export const updateOwnProfileSchema = insertUserSchema.omit({ role: true, status: true, password: true }).partial();

// Schema for register (public registration)
export const registerUserSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "Senha deve ter no mínimo 6 caracteres"),
  firstName: z.string().min(1, "Nome é obrigatório"),
  lastName: z.string().min(1, "Sobrenome é obrigatório"),
});

// Schema for login
export const loginUserSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(1, "Senha é obrigatória"),
});

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpdateUser = z.infer<typeof updateUserSchema>;
export type UpdateOwnProfile = z.infer<typeof updateOwnProfileSchema>;
export type RegisterUser = z.infer<typeof registerUserSchema>;
export type LoginUser = z.infer<typeof loginUserSchema>;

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

// Tabela de comentários
export const comments = pgTable("comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  taskIdIdx: index("comments_task_id_idx").on(table.taskId),
  userIdIdx: index("comments_user_id_idx").on(table.userId),
}));

export const insertCommentSchema = createInsertSchema(comments, {
  content: z.string().min(1, "Comentário não pode estar vazio"),
}).omit({
  id: true,
  createdAt: true,
  userId: true,
});

export type Comment = typeof comments.$inferSelect;
export type CommentWithUser = Comment & { user: User };
export type InsertComment = z.infer<typeof insertCommentSchema>;

// Tabela de notificações
export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: notificationTypeEnum("type").notNull(),
  taskId: varchar("task_id").references(() => tasks.id, { onDelete: "cascade" }),
  message: text("message").notNull(),
  read: boolean("read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index("notifications_user_id_idx").on(table.userId),
  readIdx: index("notifications_read_idx").on(table.read),
  taskIdIdx: index("notifications_task_id_idx").on(table.taskId),
}));

export const insertNotificationSchema = createInsertSchema(notifications, {
  message: z.string().min(1, "Mensagem é obrigatória"),
  type: z.enum(["task_assigned", "task_commented", "task_status_changed"]),
  taskId: z.string().optional(),
}).omit({
  id: true,
  createdAt: true,
  userId: true,
});

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;

// Tabela de tokens de redefinição de senha
export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  used: boolean("used").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index("password_reset_tokens_user_id_idx").on(table.userId),
  tokenIdx: index("password_reset_tokens_token_idx").on(table.token),
  expiresAtIdx: index("password_reset_tokens_expires_at_idx").on(table.expiresAt),
}));

export const insertPasswordResetTokenSchema = createInsertSchema(passwordResetTokens).omit({
  id: true,
  createdAt: true,
});

export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;
export type InsertPasswordResetToken = z.infer<typeof insertPasswordResetTokenSchema>;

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
