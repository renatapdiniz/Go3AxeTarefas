import { 
  users, 
  companies,
  tasks,
  type User,
  type Company,
  type Task,
  type TaskWithCompany,
  type InsertCompany,
  type InsertTask,
  type UpdateTask
} from "@shared/schema";
import { db } from "./db";
import { eq, and } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  createUser(): Promise<User>;

  // Company operations
  getCompanies(): Promise<Company[]>;
  getCompany(id: string): Promise<Company | undefined>;
  createCompany(company: InsertCompany): Promise<Company>;
  updateCompany(id: string, company: InsertCompany): Promise<Company | undefined>;
  deleteCompany(id: string): Promise<void>;

  // Task operations
  getTasks(userId: string): Promise<TaskWithCompany[]>;
  getTask(id: string): Promise<TaskWithCompany | undefined>;
  createTask(userId: string, task: InsertTask): Promise<TaskWithCompany>;
  updateTask(id: string, userId: string, task: UpdateTask): Promise<TaskWithCompany | undefined>;
  deleteTask(id: string, userId: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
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
  async getTasks(userId: string): Promise<TaskWithCompany[]> {
    const result = await db
      .select({
        task: tasks,
        company: companies,
      })
      .from(tasks)
      .leftJoin(companies, eq(tasks.companyId, companies.id))
      .where(eq(tasks.userId, userId))
      .orderBy(tasks.createdAt);

    return result.map(({ task, company }) => ({
      ...task,
      company: company!,
    }));
  }

  async getTask(id: string): Promise<TaskWithCompany | undefined> {
    const result = await db
      .select({
        task: tasks,
        company: companies,
      })
      .from(tasks)
      .leftJoin(companies, eq(tasks.companyId, companies.id))
      .where(eq(tasks.id, id));

    if (result.length === 0) return undefined;

    const { task, company } = result[0];
    return {
      ...task,
      company: company!,
    };
  }

  async createTask(userId: string, insertTask: InsertTask): Promise<TaskWithCompany> {
    const [task] = await db
      .insert(tasks)
      .values({ ...insertTask, userId })
      .returning();
    
    const company = await this.getCompany(task.companyId);
    return {
      ...task,
      company: company!,
    };
  }

  async updateTask(id: string, userId: string, updateTask: UpdateTask): Promise<TaskWithCompany | undefined> {
    const [task] = await db
      .update(tasks)
      .set({ ...updateTask, updatedAt: new Date() })
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
      .returning();
    
    if (!task) return undefined;
    
    const company = await this.getCompany(task.companyId);
    return {
      ...task,
      company: company!,
    };
  }

  async deleteTask(id: string, userId: string): Promise<void> {
    await db.delete(tasks).where(and(eq(tasks.id, id), eq(tasks.userId, userId)));
  }
}

export const storage = new DatabaseStorage();
