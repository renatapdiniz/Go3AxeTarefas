import { 
  users, 
  companies,
  tasks,
  comments,
  notifications,
  passwordResetTokens,
  type User,
  type Company,
  type Task,
  type TaskWithCompany,
  type TaskWithDetails,
  type InsertUser,
  type InsertCompany,
  type InsertTask,
  type UpdateTask,
  type UpdateUser,
  type UpdateOwnProfile,
  type DashboardMetrics,
  type Comment,
  type CommentWithUser,
  type InsertComment,
  type Notification,
  type InsertNotification,
  type PasswordResetToken,
  type InsertPasswordResetToken
} from "@shared/schema";
import { db } from "./db";
import { eq, and, sql as sqlOp } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUsers(): Promise<User[]>;
  createUser(userData: InsertUser): Promise<User>;
  updateUser(id: string, user: UpdateUser | UpdateOwnProfile): Promise<User | undefined>;
  countUsers(): Promise<number>;

  // Company operations
  getCompanies(): Promise<Company[]>;
  getCompany(id: string): Promise<Company | undefined>;
  createCompany(company: InsertCompany): Promise<Company>;
  updateCompany(id: string, company: InsertCompany): Promise<Company | undefined>;
  deleteCompany(id: string): Promise<void>;

  // Task operations
  getTasks(userId: string): Promise<TaskWithDetails[]>;
  getTeamTasks(): Promise<TaskWithDetails[]>;
  getTask(id: string): Promise<TaskWithDetails | undefined>;
  getTaskById(id: string): Promise<Task | undefined>;
  createTask(userId: string, task: InsertTask): Promise<TaskWithDetails>;
  updateTask(id: string, userId: string, task: UpdateTask): Promise<TaskWithDetails | undefined>;
  deleteTask(id: string, userId: string): Promise<void>;

  // Comment operations
  getTaskComments(taskId: string): Promise<CommentWithUser[]>;
  createComment(comment: InsertComment & { taskId: string; userId: string }): Promise<CommentWithUser>;

  // Notification operations
  getUserNotifications(userId: string): Promise<Notification[]>;
  getUnreadNotificationCount(userId: string): Promise<number>;
  createNotification(notification: InsertNotification & { userId: string }): Promise<Notification>;
  markNotificationAsRead(id: string, userId: string): Promise<void>;
  markAllNotificationsAsRead(userId: string): Promise<void>;

  // Dashboard operations
  getDashboardMetrics(): Promise<DashboardMetrics>;

  // Password Reset operations
  createPasswordResetToken(userId: string, token: string, expiresAt: Date): Promise<PasswordResetToken>;
  getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined>;
  markTokenAsUsed(token: string): Promise<void>;
  deleteExpiredTokens(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // Aliases for self-joins
  private creator = alias(users, "creator");
  private assignedTo = alias(users, "assignedTo");

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(users.createdAt);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(userData: InsertUser): Promise<User> {
    // Use PostgreSQL advisory lock to prevent concurrent first-user race conditions
    // Lock ID: 123456789 (reserved for first-user check)
    const FIRST_USER_LOCK_ID = 123456789;

    const user = await db.transaction(async (tx) => {
      // Acquire advisory lock at the start of the transaction
      await tx.execute(sqlOp`SELECT pg_advisory_xact_lock(${FIRST_USER_LOCK_ID})`);

      // Check if this is the first user (protected by advisory lock)
      const existingUsersCount = await tx
        .select({ count: sqlOp<number>`count(*)::int` })
        .from(users);
      const isFirstUser = (existingUsersCount[0]?.count || 0) === 0;

      // Insert new user with appropriate role and status
      // First user gets admin + approved automatically
      const [newUser] = await tx
        .insert(users)
        .values({
          ...userData,
          role: isFirstUser ? "admin" : (userData.role || "member"),
          status: isFirstUser ? "approved" : (userData.status || "pending_approval"),
          updatedAt: new Date(),
        })
        .returning();
      return newUser;
    });

    return user;
  }

  async updateUser(id: string, updateUser: UpdateUser | UpdateOwnProfile): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({...updateUser, updatedAt: new Date()})
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async countUsers(): Promise<number> {
    const result = await db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(users);
    return result[0]?.count || 0;
  }

  // Company operations
  async getCompanies(): Promise<Company[]> {
    return await db.select().from(companies).orderBy(companies.createdAt);
  }

  async getCompany(id: string): Promise<Company | undefined> {
    const [company] = await db.select().from(companies).where(eq(companies.id, id));
    return company || undefined;
  }

  async createCompany(insertCompany: InsertCompany): Promise<Company> {
    const [company] = await db.insert(companies).values(insertCompany).returning();
    return company;
  }

  async updateCompany(id: string, insertCompany: InsertCompany): Promise<Company | undefined> {
    const [company] = await db
      .update(companies)
      .set(insertCompany)
      .where(eq(companies.id, id))
      .returning();
    return company || undefined;
  }

  async deleteCompany(id: string): Promise<void> {
    await db.delete(companies).where(eq(companies.id, id));
  }

  // Task operations
  async getTasks(userId: string): Promise<TaskWithDetails[]> {
    // Return tasks where user is the creator OR the assigned user
    const result = await db
      .select({
        task: tasks,
        company: companies,
        creator: this.creator,
        assignedTo: this.assignedTo,
      })
      .from(tasks)
      .leftJoin(companies, eq(tasks.companyId, companies.id))
      .leftJoin(this.creator, eq(tasks.userId, this.creator.id))
      .leftJoin(this.assignedTo, eq(tasks.assignedToUserId, this.assignedTo.id))
      .where(sqlOp`(${tasks.userId} = ${userId} OR ${tasks.assignedToUserId} = ${userId})`)
      .orderBy(tasks.createdAt);

    return result.map(({ task, company, creator, assignedTo }) => ({
      ...task,
      company: company!,
      creator: creator!,
      assignedTo: assignedTo || null,
    }));
  }

  async getTeamTasks(): Promise<TaskWithDetails[]> {
    const result = await db
      .select({
        task: tasks,
        company: companies,
        creator: this.creator,
        assignedTo: this.assignedTo,
      })
      .from(tasks)
      .leftJoin(companies, eq(tasks.companyId, companies.id))
      .leftJoin(this.creator, eq(tasks.userId, this.creator.id))
      .leftJoin(this.assignedTo, eq(tasks.assignedToUserId, this.assignedTo.id))
      .orderBy(tasks.createdAt);

    return result.map(({ task, company, creator, assignedTo }) => ({
      ...task,
      company: company!,
      creator: creator!,
      assignedTo: assignedTo || null,
    }));
  }

  async getTask(id: string): Promise<TaskWithDetails | undefined> {
    const result = await db
      .select({
        task: tasks,
        company: companies,
        creator: this.creator,
        assignedTo: this.assignedTo,
      })
      .from(tasks)
      .leftJoin(companies, eq(tasks.companyId, companies.id))
      .leftJoin(this.creator, eq(tasks.userId, this.creator.id))
      .leftJoin(this.assignedTo, eq(tasks.assignedToUserId, this.assignedTo.id))
      .where(eq(tasks.id, id));

    if (result.length === 0) return undefined;

    const { task, company, creator, assignedTo } = result[0];
    return {
      ...task,
      company: company!,
      creator: creator!,
      assignedTo: assignedTo || null,
    };
  }

  async createTask(userId: string, insertTask: InsertTask): Promise<TaskWithDetails> {
    const [task] = await db
      .insert(tasks)
      .values({ ...insertTask, userId })
      .returning();
    
    const result = await db
      .select({
        company: companies,
        creator: this.creator,
        assignedTo: this.assignedTo,
      })
      .from(tasks)
      .leftJoin(companies, eq(tasks.companyId, companies.id))
      .leftJoin(this.creator, eq(tasks.userId, this.creator.id))
      .leftJoin(this.assignedTo, eq(tasks.assignedToUserId, this.assignedTo.id))
      .where(eq(tasks.id, task.id));

    const { company, creator, assignedTo } = result[0];
    return {
      ...task,
      company: company!,
      creator: creator!,
      assignedTo: assignedTo || null,
    };
  }

  async updateTask(id: string, userId: string, updateTask: UpdateTask): Promise<TaskWithDetails | undefined> {
    // Allow update if user is the creator OR the assigned user
    const [task] = await db
      .update(tasks)
      .set({ ...updateTask, updatedAt: new Date() })
      .where(
        and(
          eq(tasks.id, id),
          sqlOp`(${tasks.userId} = ${userId} OR ${tasks.assignedToUserId} = ${userId})`
        )
      )
      .returning();
    
    if (!task) return undefined;
    
    const result = await db
      .select({
        company: companies,
        creator: this.creator,
        assignedTo: this.assignedTo,
      })
      .from(tasks)
      .leftJoin(companies, eq(tasks.companyId, companies.id))
      .leftJoin(this.creator, eq(tasks.userId, this.creator.id))
      .leftJoin(this.assignedTo, eq(tasks.assignedToUserId, this.assignedTo.id))
      .where(eq(tasks.id, task.id));

    const { company, creator, assignedTo } = result[0];
    return {
      ...task,
      company: company!,
      creator: creator!,
      assignedTo: assignedTo || null,
    };
  }

  async deleteTask(id: string, userId: string): Promise<void> {
    // Allow delete if user is the creator OR the assigned user
    await db.delete(tasks).where(
      and(
        eq(tasks.id, id),
        sqlOp`(${tasks.userId} = ${userId} OR ${tasks.assignedToUserId} = ${userId})`
      )
    );
  }

  // Get task by ID (without joins)
  async getTaskById(id: string): Promise<Task | undefined> {
    const [task] = await db.select().from(tasks).where(eq(tasks.id, id));
    return task || undefined;
  }

  // Comment operations
  async getTaskComments(taskId: string): Promise<CommentWithUser[]> {
    const commentsList = await db
      .select({
        id: comments.id,
        taskId: comments.taskId,
        userId: comments.userId,
        content: comments.content,
        createdAt: comments.createdAt,
        user: users,
      })
      .from(comments)
      .leftJoin(users, eq(comments.userId, users.id))
      .where(eq(comments.taskId, taskId))
      .orderBy(comments.createdAt);

    return commentsList.map((row) => ({
      id: row.id,
      taskId: row.taskId,
      userId: row.userId,
      content: row.content,
      createdAt: row.createdAt,
      user: row.user!,
    }));
  }

  async createComment(insertComment: InsertComment & { taskId: string; userId: string }): Promise<CommentWithUser> {
    const [comment] = await db.insert(comments).values(insertComment).returning();
    const [user] = await db.select().from(users).where(eq(users.id, comment.userId));
    return { ...comment, user: user! };
  }

  // Notification operations
  async getUserNotifications(userId: string): Promise<Notification[]> {
    return await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(notifications.createdAt);
  }

  async getUnreadNotificationCount(userId: string): Promise<number> {
    const result = await db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.read, false)));
    return result[0]?.count || 0;
  }

  async createNotification(insertNotification: InsertNotification & { userId: string }): Promise<Notification> {
    const [notification] = await db.insert(notifications).values(insertNotification).returning();
    return notification;
  }

  async markNotificationAsRead(id: string, userId: string): Promise<void> {
    await db
      .update(notifications)
      .set({ read: true })
      .where(and(eq(notifications.id, id), eq(notifications.userId, userId)));
  }

  async markAllNotificationsAsRead(userId: string): Promise<void> {
    await db
      .update(notifications)
      .set({ read: true })
      .where(eq(notifications.userId, userId));
  }

  // Dashboard operations
  async getDashboardMetrics(): Promise<DashboardMetrics> {
    // Get tasks by status
    const tasksByStatusResult = await db
      .select({
        status: tasks.status,
        count: sqlOp<number>`count(*)::int`,
      })
      .from(tasks)
      .groupBy(tasks.status);

    const tasksByStatus = {
      todo: 0,
      in_progress: 0,
      completed: 0,
    };
    tasksByStatusResult.forEach((row) => {
      tasksByStatus[row.status] = row.count;
    });

    // Get tasks by user
    const tasksByUser = await db
      .select({
        userId: tasks.userId,
        count: sqlOp<number>`count(*)::int`,
      })
      .from(tasks)
      .groupBy(tasks.userId);

    // Get tasks by company
    const tasksByCompanyRaw = await db
      .select({
        companyId: tasks.companyId,
        companyName: companies.name,
        count: sqlOp<number>`count(*)::int`,
      })
      .from(tasks)
      .leftJoin(companies, eq(tasks.companyId, companies.id))
      .groupBy(tasks.companyId, companies.name);

    // Filter out null company names and map to correct type
    const tasksByCompany = tasksByCompanyRaw
      .filter((row) => row.companyName !== null)
      .map((row) => ({
        companyId: row.companyId,
        companyName: row.companyName as string,
        count: row.count,
      }));

    return {
      tasksByStatus,
      tasksByUser,
      tasksByCompany,
    };
  }

  // Password Reset operations
  async createPasswordResetToken(userId: string, token: string, expiresAt: Date): Promise<PasswordResetToken> {
    const [resetToken] = await db
      .insert(passwordResetTokens)
      .values({
        userId,
        token,
        expiresAt,
        used: false,
      })
      .returning();
    return resetToken;
  }

  async getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined> {
    const [resetToken] = await db
      .select()
      .from(passwordResetTokens)
      .where(eq(passwordResetTokens.token, token));
    return resetToken || undefined;
  }

  async markTokenAsUsed(token: string): Promise<void> {
    await db
      .update(passwordResetTokens)
      .set({ used: true })
      .where(eq(passwordResetTokens.token, token));
  }

  async deleteExpiredTokens(): Promise<void> {
    await db
      .delete(passwordResetTokens)
      .where(sqlOp`${passwordResetTokens.expiresAt} < NOW()`);
  }
}

export const storage = new DatabaseStorage();
