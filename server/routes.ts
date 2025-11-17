import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertCompanySchema, insertTaskSchema, updateTaskSchema, insertCommentSchema, insertNotificationSchema, updateUserSchema, updateOwnProfileSchema } from "@shared/schema";
import { setupAuth, isAuthenticated } from "./replitAuth";

// WebSocket clients storage
const wsClients = new Set<WebSocket>();

export function broadcast(message: any) {
  const data = JSON.stringify(message);
  wsClients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup Replit Auth
  await setupAuth(app);

  // Get current user info with approval status check (isAuthenticated is critical here!)
  app.get("/api/auth/user", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Middleware to check approval status (after auth)
  const requireApproved = async (req: any, res: Response, next: Function) => {
    const userId = req.user?.claims?.sub;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.status !== "approved") {
      return res.status(403).json({ 
        message: "Awaiting admin approval",
        status: user.status 
      });
    }

    next();
  };

  // Permission middleware
  const requireAdmin = async (req: any, res: Response, next: Function) => {
    const userId = req.user?.claims?.sub;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.status !== "approved") {
      return res.status(403).json({ message: "Awaiting admin approval" });
    }

    if (user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }
    
    next();
  };

  // Get all users (for assignment dropdown) - approved only
  app.get("/api/users", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const users = await storage.getUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  // Get pending users (admin only)
  app.get("/api/users/pending", isAuthenticated, requireAdmin, async (req: any, res: Response) => {
    try {
      const users = await storage.getUsers();
      const pendingUsers = users.filter(u => u.status === "pending_approval");
      res.json(pendingUsers);
    } catch (error) {
      console.error("Error fetching pending users:", error);
      res.status(500).json({ error: "Failed to fetch pending users" });
    }
  });

  // Get pending users count (admin only)
  app.get("/api/users/pending/count", isAuthenticated, requireAdmin, async (req: any, res: Response) => {
    try {
      const users = await storage.getUsers();
      const count = users.filter(u => u.status === "pending_approval").length;
      res.json({ count });
    } catch (error) {
      console.error("Error counting pending users:", error);
      res.status(500).json({ error: "Failed to count pending users" });
    }
  });

  // Approve user (admin only)
  app.post("/api/users/:id/approve", isAuthenticated, requireAdmin, async (req: any, res: Response) => {
    try {
      const { id } = req.params;
      const { role } = req.body;

      if (!role || !["admin", "member"].includes(role)) {
        return res.status(400).json({ error: "Invalid role" });
      }

      const updated = await storage.updateUser(id, { status: "approved", role });
      broadcast({ type: "user_updated", user: updated });
      res.json(updated);
    } catch (error) {
      console.error("Error approving user:", error);
      res.status(500).json({ error: "Failed to approve user" });
    }
  });

  // Reject user (admin only)
  app.post("/api/users/:id/reject", isAuthenticated, requireAdmin, async (req: any, res: Response) => {
    try {
      const { id } = req.params;
      const updated = await storage.updateUser(id, { status: "rejected" });
      broadcast({ type: "user_updated", user: updated });
      res.json(updated);
    } catch (error) {
      console.error("Error rejecting user:", error);
      res.status(500).json({ error: "Failed to reject user" });
    }
  });

  // Update user profile (own profile only, role and status excluded for security)
  app.put("/api/users/:id", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;

      // Explicit security guard: Reject any attempt to change role through this endpoint
      if (req.body.role !== undefined) {
        return res.status(403).json({ error: "Cannot change role through profile update. Use admin-only role endpoint." });
      }

      // Users can only update their own profile
      if (id !== userId) {
        return res.status(403).json({ error: "Cannot update other users' profiles" });
      }

      const validated = updateOwnProfileSchema.parse(req.body);
      const updated = await storage.updateUser(id, validated);
      
      broadcast({ type: "user_updated", user: updated });
      res.json(updated);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ error: "Failed to update user" });
    }
  });

  // Update user role (admin only)
  app.put("/api/users/:id/role", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { role } = req.body;

      if (!role || !["admin", "member"].includes(role)) {
        return res.status(400).json({ error: "Invalid role" });
      }

      const updated = await storage.updateUser(id, { role });
      broadcast({ type: "user_updated", user: updated });
      res.json(updated);
    } catch (error) {
      console.error("Error updating user role:", error);
      res.status(500).json({ error: "Failed to update user role" });
    }
  });

  // Company routes
  app.get("/api/companies", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const companies = await storage.getCompanies();
      res.json(companies);
    } catch (error) {
      console.error("Error fetching companies:", error);
      res.status(500).json({ error: "Failed to fetch companies" });
    }
  });

  app.get("/api/companies/:id", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const company = await storage.getCompany(req.params.id);
      if (!company) {
        return res.status(404).json({ error: "Company not found" });
      }
      res.json(company);
    } catch (error) {
      console.error("Error fetching company:", error);
      res.status(500).json({ error: "Failed to fetch company" });
    }
  });

  app.post("/api/companies", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const data = insertCompanySchema.parse(req.body);
      const company = await storage.createCompany(data);
      broadcast({ type: "company_created", data: company });
      res.status(201).json(company);
    } catch (error) {
      console.error("Error creating company:", error);
      res.status(400).json({ error: "Invalid company data" });
    }
  });

  app.put("/api/companies/:id", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const data = insertCompanySchema.parse(req.body);
      const company = await storage.updateCompany(req.params.id, data);
      if (!company) {
        return res.status(404).json({ error: "Company not found" });
      }
      broadcast({ type: "company_updated", data: company });
      res.json(company);
    } catch (error) {
      console.error("Error updating company:", error);
      res.status(400).json({ error: "Invalid company data" });
    }
  });

  app.delete("/api/companies/:id", requireAdmin, async (req: Request, res: Response) => {
    try {
      await storage.deleteCompany(req.params.id);
      broadcast({ type: "company_deleted", data: { id: req.params.id } });
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting company:", error);
      res.status(500).json({ error: "Failed to delete company" });
    }
  });

  // Task routes
  app.get("/api/tasks", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const userId = (req as any).user.claims.sub;
      const tasks = await storage.getTasks(userId);
      res.json(tasks);
    } catch (error) {
      console.error("Error fetching tasks:", error);
      res.status(500).json({ error: "Failed to fetch tasks" });
    }
  });

  // Get all team tasks (not filtered by user)
  app.get("/api/team/tasks", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const tasks = await storage.getTeamTasks();
      res.json(tasks);
    } catch (error) {
      console.error("Error fetching team tasks:", error);
      res.status(500).json({ error: "Failed to fetch team tasks" });
    }
  });

  app.get("/api/tasks/:id", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const task = await storage.getTask(req.params.id);
      if (!task) {
        return res.status(404).json({ error: "Task not found" });
      }
      res.json(task);
    } catch (error) {
      console.error("Error fetching task:", error);
      res.status(500).json({ error: "Failed to fetch task" });
    }
  });

  app.post("/api/tasks", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const userId = (req as any).user.claims.sub;
      const data = insertTaskSchema.parse(req.body);
      const task = await storage.createTask(userId, data);
      broadcast({ type: "task_created", data: task, userId });
      res.status(201).json(task);
    } catch (error) {
      console.error("Error creating task:", error);
      res.status(400).json({ error: "Invalid task data" });
    }
  });

  app.put("/api/tasks/:id", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const userId = (req as any).user.claims.sub;
      const data = updateTaskSchema.parse(req.body);
      const task = await storage.updateTask(req.params.id, userId, data);
      if (!task) {
        return res.status(404).json({ error: "Task not found" });
      }
      broadcast({ type: "task_updated", data: task, userId });
      res.json(task);
    } catch (error) {
      console.error("Error updating task:", error);
      res.status(400).json({ error: "Invalid task data" });
    }
  });

  app.delete("/api/tasks/:id", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const userId = (req as any).user.claims.sub;
      await storage.deleteTask(req.params.id, userId);
      broadcast({ type: "task_deleted", data: { id: req.params.id }, userId });
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting task:", error);
      res.status(500).json({ error: "Failed to delete task" });
    }
  });

  // Dashboard routes (admin only)
  app.get("/api/dashboard/metrics", requireAdmin, async (req: Request, res: Response) => {
    try {
      const metrics = await storage.getDashboardMetrics();
      res.json(metrics);
    } catch (error) {
      console.error("Error fetching dashboard metrics:", error);
      res.status(500).json({ error: "Failed to fetch metrics" });
    }
  });

  // Comment routes
  app.get("/api/tasks/:taskId/comments", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const { taskId } = req.params;
      const comments = await storage.getTaskComments(taskId);
      res.json(comments);
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ error: "Failed to fetch comments" });
    }
  });

  app.post("/api/tasks/:taskId/comments", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const { taskId } = req.params;
      const userId = (req as any).user.claims.sub;
      const validated = insertCommentSchema.parse(req.body);
      const comment = await storage.createComment({ ...validated, taskId, userId });
      
      // Create notification for task assignee or creator
      const task = await storage.getTaskById(taskId);
      if (task && task.assignedToUserId && task.assignedToUserId !== userId) {
        const notification = await storage.createNotification({
          userId: task.assignedToUserId,
          type: "task_commented",
          taskId,
          message: `Novo comentário na tarefa "${task.title}"`,
        });
        broadcast({ 
          type: "notification_created", 
          userId: task.assignedToUserId,
          notification 
        });
      }
      
      broadcast({ type: "comment_created", taskId, comment });
      res.status(201).json(comment);
    } catch (error) {
      console.error("Error creating comment:", error);
      res.status(500).json({ error: "Failed to create comment" });
    }
  });

  // Notification routes
  app.get("/api/notifications", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const userId = (req as any).user.claims.sub;
      const notifications = await storage.getUserNotifications(userId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ error: "Failed to fetch notifications" });
    }
  });

  app.get("/api/notifications/unread-count", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const userId = (req as any).user.claims.sub;
      const count = await storage.getUnreadNotificationCount(userId);
      res.json({ count });
    } catch (error) {
      console.error("Error fetching unread count:", error);
      res.status(500).json({ error: "Failed to fetch unread count" });
    }
  });

  app.post("/api/notifications/:id/mark-read", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const { id } = req.params;
      const userId = (req as any).user.claims.sub;
      await storage.markNotificationAsRead(id, userId);
      broadcast({ type: "notification_read", notificationId: id, userId });
      res.status(204).send();
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ error: "Failed to mark notification as read" });
    }
  });

  app.post("/api/notifications/mark-all-read", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const userId = (req as any).user.claims.sub;
      await storage.markAllNotificationsAsRead(userId);
      broadcast({ type: "all_notifications_read", userId });
      res.status(204).send();
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      res.status(500).json({ error: "Failed to mark all notifications as read" });
    }
  });

  const httpServer = createServer(app);

  // Setup WebSocket server on specific path to avoid conflicts with Vite HMR
  const wss = new WebSocketServer({ 
    server: httpServer,
    path: "/api/ws"
  });

  wss.on("connection", (ws: WebSocket) => {
    console.log("WebSocket client connected to /api/ws");
    wsClients.add(ws);

    ws.on("close", () => {
      console.log("WebSocket client disconnected from /api/ws");
      wsClients.delete(ws);
    });

    ws.on("error", (error) => {
      console.error("WebSocket error:", error);
      wsClients.delete(ws);
    });
  });

  return httpServer;
}
