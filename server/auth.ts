import bcrypt from "bcrypt";
import type { Request, Response } from "express";

const SALT_ROUNDS = 10;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function isAuthenticated(req: any, res: Response, next: Function) {
  if (req.session?.userId) {
    return next();
  }
  return res.status(401).json({ message: "Não autenticado" });
}
