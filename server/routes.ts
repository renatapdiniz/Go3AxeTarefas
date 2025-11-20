import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { randomBytes } from "crypto";
import { storage } from "./storage";
import { 
  insertCompanySchema, 
  insertTaskSchema, 
  updateTaskSchema, 
  insertCommentSchema, 
  insertNotificationSchema, 
  updateUserSchema, 
  updateOwnProfileSchema,
  registerUserSchema,
  loginUserSchema,
  insertUserSchema
} from "@shared/schema";
import { isAuthenticated, hashPassword, verifyPassword } from "./auth";

// WebSocket clients storage
const wsClients = new Set<WebSocket>();

// Helper function to remove password from user objects recursively
function sanitizeUserData(obj: any): any {
  if (!obj || typeof obj !== 'object') return obj;
  
  // Handle Date objects by converting to ISO string
  if (obj instanceof Date) {
    return obj.toISOString();
  }
  
  if (Array.isArray(obj)) {
    return obj.map(sanitizeUserData);
  }
  
  const sanitized: any = {};
  for (const key in obj) {
    if (key === 'password') continue; // Skip password field
    
    if (obj[key] && typeof obj[key] === 'object') {
      sanitized[key] = sanitizeUserData(obj[key]);
    } else {
      sanitized[key] = obj[key];
    }
  }
  return sanitized;
}

export function broadcast(message: any) {
  // Sanitize message to remove any password fields before broadcasting
  const sanitizedMessage = sanitizeUserData(message);
  const data = JSON.stringify(sanitizedMessage);
  wsClients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

export async function registerRoutes(app: Express): Promise<Server> {
  // ========== Authentication Endpoints ==========
  
  // Register new user (public endpoint)
  app.post("/api/register", async (req: Request, res: Response) => {
    try {
      const validated = registerUserSchema.parse(req.body);
      
      // Check if email already exists
      const existingUser = await storage.getUserByEmail(validated.email);
      if (existingUser) {
        return res.status(400).json({ message: "Email já está em uso" });
      }

      // Hash password
      const passwordHash = await hashPassword(validated.password);

      // Create user (first user becomes admin + approved automatically)
      const user = await storage.createUser({
        email: validated.email,
        password: passwordHash,
        firstName: validated.firstName,
        lastName: validated.lastName,
        role: "member", // Will be overridden to "admin" for first user by storage layer
        status: "pending_approval", // Will be overridden to "approved" for first user by storage layer
      });

      // Remove password from response
      const { password: _, ...userWithoutPassword } = user;

      // If user is approved (first user), log them in automatically
      if (user.status === "approved") {
        (req.session as any).userId = user.id;
      }

      // Sanitize before sending
      const sanitizedUser = sanitizeUserData(userWithoutPassword);
      res.status(201).json(sanitizedUser);
    } catch (error: any) {
      console.error("Error registering user:", error);
      res.status(400).json({ message: error.message || "Falha ao registrar usuário" });
    }
  });

  // Login endpoint
  app.post("/api/login", async (req: Request, res: Response) => {
    try {
      const validated = loginUserSchema.parse(req.body);

      // Find user by email
      const user = await storage.getUserByEmail(validated.email);
      if (!user) {
        return res.status(401).json({ message: "Email ou senha inválidos" });
      }

      // Verify password
      const isValidPassword = await verifyPassword(validated.password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Email ou senha inválidos" });
      }

      // Check if user is rejected
      if (user.status === "rejected") {
        return res.status(403).json({ 
          message: "Seu acesso foi recusado",
          status: "rejected" 
        });
      }

      // Set session
      (req.session as any).userId = user.id;

      // Remove password from response
      const { password: _, ...userWithoutPassword } = user;
      // Sanitize before sending
      const sanitizedUser = sanitizeUserData(userWithoutPassword);
      res.json(sanitizedUser);
    } catch (error: any) {
      console.error("Error logging in:", error);
      res.status(400).json({ message: error.message || "Falha ao fazer login" });
    }
  });

  // Logout endpoint
  app.post("/api/logout", (req: Request, res: Response) => {
    req.session.destroy((err) => {
      if (err) {
        console.error("Error destroying session:", err);
        return res.status(500).json({ message: "Falha ao fazer logout" });
      }
      res.json({ message: "Logout realizado com sucesso" });
    });
  });

  // Get current user info
  app.get("/api/auth/user", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.session.userId;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "Usuário não encontrado" });
      }

      // Remove password from response
      const { password: _, ...userWithoutPassword } = user;
      // Sanitize before sending
      const sanitizedUser = sanitizeUserData(userWithoutPassword);
      res.json(sanitizedUser);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Falha ao buscar usuário" });
    }
  });

  // ========== Middleware Functions ==========
  
  // Middleware to check approval status (after auth)
  const requireApproved = async (req: any, res: Response, next: Function) => {
    const userId = req.session?.userId;
    if (!userId) {
      return res.status(401).json({ message: "Não autorizado" });
    }

    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "Usuário não encontrado" });
    }

    if (user.status !== "approved") {
      return res.status(403).json({ 
        message: "Aguardando aprovação do admin",
        status: user.status 
      });
    }

    next();
  };

  // Permission middleware
  const requireAdmin = async (req: any, res: Response, next: Function) => {
    const userId = req.session?.userId;
    if (!userId) {
      return res.status(401).json({ message: "Não autorizado" });
    }
    
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "Usuário não encontrado" });
    }

    if (user.status !== "approved") {
      return res.status(403).json({ message: "Aguardando aprovação do admin" });
    }

    if (user.role !== "admin") {
      return res.status(403).json({ message: "Acesso de admin necessário" });
    }
    
    next();
  };

  // ========== User Management Endpoints ==========

  // Admin creates user (already approved) - PROTECTED: admin only
  app.post("/api/users/create", isAuthenticated, requireAdmin, async (req: any, res: Response) => {
    try {
      // Validate input
      const validated = insertUserSchema.parse(req.body);
      
      // Check if email already exists
      const existingUser = await storage.getUserByEmail(validated.email);
      if (existingUser) {
        return res.status(400).json({ message: "Email já está em uso" });
      }

      // Hash password BEFORE sending to storage
      const passwordHash = await hashPassword(validated.password);

      // Admin-created users are always approved with specified role
      const user = await storage.createUser({
        email: validated.email,
        password: passwordHash, // Already hashed
        firstName: validated.firstName,
        lastName: validated.lastName,
        role: validated.role || "member",
        status: "approved", // Admin-created users are pre-approved
      });

      // Remove password from response
      const { password: _, ...userWithoutPassword } = user;
      // Sanitize before broadcasting and returning
      const sanitizedUser = sanitizeUserData(userWithoutPassword);
      broadcast({ type: "user_created", user: sanitizedUser });
      res.status(201).json(sanitizedUser);
    } catch (error: any) {
      console.error("Error creating user:", error);
      res.status(400).json({ message: error.message || "Falha ao criar usuário" });
    }
  });

  // Get all users (for assignment dropdown) - approved only
  app.get("/api/users", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const users = await storage.getUsers();
      // Sanitize to remove password from all users
      const sanitizedUsers = sanitizeUserData(users);
      res.json(sanitizedUsers);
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
      // Sanitize to remove password from all users
      const sanitizedUsers = sanitizeUserData(pendingUsers);
      res.json(sanitizedUsers);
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
      // Sanitize before broadcasting/returning
      const sanitizedUser = sanitizeUserData(updated);
      broadcast({ type: "user_updated", user: sanitizedUser });
      res.json(sanitizedUser);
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
      // Sanitize before broadcasting/returning
      const sanitizedUser = sanitizeUserData(updated);
      broadcast({ type: "user_updated", user: sanitizedUser });
      res.json(sanitizedUser);
    } catch (error) {
      console.error("Error rejecting user:", error);
      res.status(500).json({ error: "Failed to reject user" });
    }
  });

  // Update user profile (own profile only, role and status excluded for security)
  app.put("/api/users/:id", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const { id } = req.params;
      const userId = req.session.userId;

      // Explicit security guard: Reject any attempt to change role through this endpoint
      if (req.body.role !== undefined) {
        return res.status(403).json({ error: "Não é possível alterar permissão através da atualização de perfil." });
      }

      // Users can only update their own profile
      if (id !== userId) {
        return res.status(403).json({ error: "Não é possível atualizar perfis de outros usuários" });
      }

      const validated = updateOwnProfileSchema.parse(req.body);
      const updated = await storage.updateUser(id, validated);
      
      // Sanitize before broadcasting/returning
      const sanitizedUser = sanitizeUserData(updated);
      broadcast({ type: "user_updated", user: sanitizedUser });
      res.json(sanitizedUser);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ error: "Falha ao atualizar usuário" });
    }
  });

  // Update user role (admin only) - PROTECTED: admin only
  app.put("/api/users/:id/role", isAuthenticated, requireAdmin, async (req: any, res: Response) => {
    try {
      const { id } = req.params;
      const { role } = req.body;

      if (!role || !["admin", "member"].includes(role)) {
        return res.status(400).json({ error: "Invalid role" });
      }

      const updated = await storage.updateUser(id, { role });
      // Sanitize before broadcasting/returning
      const sanitizedUser = sanitizeUserData(updated);
      broadcast({ type: "user_updated", user: sanitizedUser });
      res.json(sanitizedUser);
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
      console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      console.log("📝 POST /api/companies - CREATE COMPANY REQUEST");
      console.log("👤 User ID:", req.session?.userId);
      console.log("📦 Request body:", JSON.stringify(req.body, null, 2));
      
      const data = insertCompanySchema.parse(req.body);
      console.log("✅ Schema validation passed");
      console.log("📊 Validated data:", JSON.stringify(data, null, 2));
      
      const company = await storage.createCompany(data);
      console.log("✅ Company created successfully:", company.id);
      console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      
      broadcast({ type: "company_created", data: company });
      res.status(201).json(company);
    } catch (error: any) {
      console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      console.error("❌ ERROR CREATING COMPANY");
      console.error("Error type:", error.constructor.name);
      console.error("Error message:", error.message);
      console.error("Error stack:", error.stack);
      if (error.issues) {
        console.error("Zod validation errors:", JSON.stringify(error.issues, null, 2));
      }
      console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      
      const errorMessage = error.issues 
        ? `Validação falhou: ${error.issues.map((i: any) => i.message).join(", ")}`
        : error.message || "Invalid company data";
      
      res.status(400).json({ error: errorMessage });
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

  app.delete("/api/companies/:id", isAuthenticated, requireAdmin, async (req: any, res: Response) => {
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
      const userId = req.session.userId;
      const tasks = await storage.getTasks(userId);
      // Sanitize tasks to remove password from embedded user objects
      const sanitizedTasks = sanitizeUserData(tasks);
      res.json(sanitizedTasks);
    } catch (error) {
      console.error("Error fetching tasks:", error);
      res.status(500).json({ error: "Failed to fetch tasks" });
    }
  });

  // Get all team tasks (not filtered by user)
  app.get("/api/team/tasks", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const tasks = await storage.getTeamTasks();
      // Sanitize tasks to remove password from embedded user objects
      const sanitizedTasks = sanitizeUserData(tasks);
      res.json(sanitizedTasks);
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
      // Sanitize task to remove password from embedded user objects
      const sanitizedTask = sanitizeUserData(task);
      res.json(sanitizedTask);
    } catch (error) {
      console.error("Error fetching task:", error);
      res.status(500).json({ error: "Failed to fetch task" });
    }
  });

  app.post("/api/tasks", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const userId = req.session.userId;
      const data = insertTaskSchema.parse(req.body);
      const task = await storage.createTask(userId, data);
      // Sanitize task before broadcasting and returning
      const sanitizedTask = sanitizeUserData(task);
      broadcast({ type: "task_created", data: sanitizedTask, userId });
      res.status(201).json(sanitizedTask);
    } catch (error) {
      console.error("Error creating task:", error);
      res.status(400).json({ error: "Invalid task data" });
    }
  });

  app.put("/api/tasks/:id", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const userId = req.session.userId;
      const data = updateTaskSchema.parse(req.body);
      const task = await storage.updateTask(req.params.id, userId, data);
      if (!task) {
        return res.status(404).json({ error: "Task not found" });
      }
      // Sanitize task before broadcasting and returning
      const sanitizedTask = sanitizeUserData(task);
      broadcast({ type: "task_updated", data: sanitizedTask, userId });
      res.json(sanitizedTask);
    } catch (error) {
      console.error("Error updating task:", error);
      res.status(400).json({ error: "Invalid task data" });
    }
  });

  app.delete("/api/tasks/:id", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const userId = req.session.userId;
      await storage.deleteTask(req.params.id, userId);
      broadcast({ type: "task_deleted", data: { id: req.params.id }, userId });
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting task:", error);
      res.status(500).json({ error: "Failed to delete task" });
    }
  });

  // Dashboard routes (admin only)
  app.get("/api/dashboard/metrics", isAuthenticated, requireAdmin, async (req: any, res: Response) => {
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
      // Sanitize comments to remove password from embedded user objects
      const sanitizedComments = sanitizeUserData(comments);
      res.json(sanitizedComments);
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ error: "Failed to fetch comments" });
    }
  });

  app.post("/api/tasks/:taskId/comments", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const { taskId } = req.params;
      const userId = req.session.userId;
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
        // Sanitize notification before broadcasting
        const sanitizedNotification = sanitizeUserData(notification);
        broadcast({ 
          type: "notification_created", 
          userId: task.assignedToUserId,
          notification: sanitizedNotification 
        });
      }
      
      // Sanitize comment before broadcasting and returning
      const sanitizedComment = sanitizeUserData(comment);
      broadcast({ type: "comment_created", taskId, comment: sanitizedComment });
      res.status(201).json(sanitizedComment);
    } catch (error) {
      console.error("Error creating comment:", error);
      res.status(500).json({ error: "Failed to create comment" });
    }
  });

  // Notification routes
  app.get("/api/notifications", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const userId = req.session.userId;
      const notifications = await storage.getUserNotifications(userId);
      // Sanitize notifications before returning
      const sanitizedNotifications = sanitizeUserData(notifications);
      res.json(sanitizedNotifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ error: "Failed to fetch notifications" });
    }
  });

  app.get("/api/notifications/unread-count", isAuthenticated, requireApproved, async (req: any, res: Response) => {
    try {
      const userId = req.session.userId;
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
      const userId = req.session.userId;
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
      const userId = req.session.userId;
      await storage.markAllNotificationsAsRead(userId);
      broadcast({ type: "all_notifications_read", userId });
      res.status(204).send();
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      res.status(500).json({ error: "Failed to mark all notifications as read" });
    }
  });

  // ========== Password Reset Endpoints ==========
  
  // Request password reset (public endpoint)
  app.post("/api/forgot-password", async (req: Request, res: Response) => {
    try {
      const { email } = req.body;
      
      if (!email || typeof email !== 'string') {
        return res.status(400).json({ message: "Email é obrigatório" });
      }

      // Check if user exists
      const user = await storage.getUserByEmail(email);
      
      // Always return success to prevent email enumeration attacks
      // Even if user doesn't exist, we return 200 OK
      if (!user) {
        console.log(`Password reset requested for non-existent email: ${email}`);
        return res.status(200).json({ 
          message: "Se o email existir em nossa base, você receberá um link de redefinição de senha" 
        });
      }

      // Generate secure random token (32 bytes = 64 hex characters)
      const token = randomBytes(32).toString('hex');
      
      // Token expires in 1 hour
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
      
      // Clean up old expired tokens
      await storage.deleteExpiredTokens();
      
      // Create reset token in database
      await storage.createPasswordResetToken(user.id, token, expiresAt);
      
      // Generate reset link
      const resetLink = `${process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : 'http://localhost:5000'}/reset-password/${token}`;
      
      // TODO: Send email with reset link
      // For now, just log it to console
      console.log('━'.repeat(80));
      console.log('🔐 PASSWORD RESET REQUEST');
      console.log(`📧 Email: ${email}`);
      console.log(`👤 User: ${user.firstName} ${user.lastName}`);
      console.log(`🔗 Reset Link: ${resetLink}`);
      console.log(`⏰ Expires: ${expiresAt.toLocaleString('pt-BR')}`);
      console.log('━'.repeat(80));
      
      res.status(200).json({ 
        message: "Se o email existir em nossa base, você receberá um link de redefinição de senha",
        // In development, return the link for easy testing
        ...(process.env.NODE_ENV === 'development' && { resetLink })
      });
    } catch (error: any) {
      console.error("Error in forgot password:", error);
      res.status(500).json({ message: "Erro ao processar solicitação" });
    }
  });

  // Reset password with token (public endpoint)
  app.post("/api/reset-password", async (req: Request, res: Response) => {
    try {
      const { token, password } = req.body;
      
      if (!token || typeof token !== 'string') {
        return res.status(400).json({ message: "Token é obrigatório" });
      }
      
      if (!password || typeof password !== 'string' || password.length < 6) {
        return res.status(400).json({ message: "Senha deve ter no mínimo 6 caracteres" });
      }

      // Get reset token from database
      const resetToken = await storage.getPasswordResetToken(token);
      
      if (!resetToken) {
        return res.status(400).json({ message: "Token inválido ou expirado" });
      }

      // Check if token has already been used
      if (resetToken.used) {
        return res.status(400).json({ message: "Este link de redefinição já foi utilizado" });
      }

      // Check if token has expired
      if (new Date() > new Date(resetToken.expiresAt)) {
        return res.status(400).json({ message: "Este link de redefinição expirou. Solicite um novo link" });
      }

      // Get user
      const user = await storage.getUser(resetToken.userId);
      if (!user) {
        return res.status(400).json({ message: "Usuário não encontrado" });
      }

      // Hash new password
      const passwordHash = await hashPassword(password);

      // Update user password
      await storage.updateUser(user.id, { password: passwordHash });

      // Mark token as used
      await storage.markTokenAsUsed(token);

      console.log(`✅ Password successfully reset for user: ${user.email}`);

      res.status(200).json({ message: "Senha redefinida com sucesso! Você já pode fazer login com sua nova senha" });
    } catch (error: any) {
      console.error("Error resetting password:", error);
      res.status(500).json({ message: "Erro ao redefinir senha" });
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
