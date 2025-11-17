import { 
  users, 
  companies,
  tasks,
  type User,
  type Company,
  type Task,
  type TaskWithCompany,
  type TaskWithDetails,
  type InsertCompany,
  type InsertTask,
  type UpdateTask,
  type DashboardMetrics
} from "@shared/schema";
import { db } from "./db";
import { eq, and, sql as sqlOp } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUsers(): Promise<User[]>;
  createUser(): Promise<User>;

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
  createTask(userId: string, task: InsertTask): Promise<TaskWithDetails>;
  updateTask(id: string, userId: string, task: UpdateTask): Promise<TaskWithDetails | undefined>;
  deleteTask(id: string, userId: string): Promise<void>;

  // Dashboard operations
  getDashboardMetrics(): Promise<DashboardMetrics>;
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

  async createUser(): Promise<User> {
    const [user] = await db.insert(users).values({}).returning();
    return user;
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
}

export const storage = new DatabaseStorage();
