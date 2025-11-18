import { Request, Response, NextFunction } from "express";
import createHttpError from "http-errors";
import { prisma } from "../db/prisma";
import { verifyAccessToken } from "../utils/jwt.util";

export interface AuthedRequest extends Request {
  user?: any;
}

export const requireAuth = async (req: AuthedRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return next(createHttpError(401, "Missing Authorization header"));
  const parts = authHeader.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer") return next(createHttpError(401, "Invalid Authorization header"));
  const token = parts[1];
  try {
    const payload: any = verifyAccessToken(token);
    console.log('[requireAuth] Token payload:', payload);
    const user = await prisma.user.findUnique({ where: { id: payload.id } });
    if (!user) return next(createHttpError(401, "User not found"));
    console.log('[requireAuth] User from database:', { id: user.id, email: user.email, role: user.role });
    const effectiveRole = String((payload as any)?.role || user.role || '').toUpperCase();
    req.user = { id: user.id, email: user.email, role: effectiveRole };
    next();
  } catch (err) {
    next(createHttpError(401, "Invalid or expired token"));
  }
};

export const requireRole = (roles: Array<"STUDENT"|"TEACHER"|"ADMIN">) => {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.user) return next(createHttpError(401, "Not authenticated"));

    // Normalize role to uppercase to accept tokens/users saved as 'student' or 'Student'
    const userRole = String(req.user.role || '').toUpperCase() as "STUDENT"|"TEACHER"|"ADMIN";
    
    console.log('[requireRole] Checking authorization:');
    console.log('[requireRole] User role from token:', req.user.role);
    console.log('[requireRole] Normalized role:', userRole);
    console.log('[requireRole] Required roles:', roles);
    console.log('[requireRole] Access granted:', roles.includes(userRole));
    
    if (!roles.includes(userRole)) return next(createHttpError(403, "Forbidden"));
    next();
  };
};
