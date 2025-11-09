import { Request, Response, NextFunction } from "express";
import * as authService from "../services/auth.service";
import createHttpError from "http-errors";
import { prisma } from "../db/prisma";
import { signAccessToken, verifyRefreshToken, verifyAccessToken } from "../utils/jwt.util";

export const register = async (req: Request, res: Response, next: NextFunction) => {
  const { email, password, name, role } = req.body;
  try {
    const user = await authService.registerUser(email, password, name, role);
    res.status(201).json({
      success: true,
      user: { id: user.id, email: user.email, role: user.role },
    });
  } catch (err: any) {
    next(createHttpError(400, err.message));
  }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
  const { email, loginId, password } = req.body as any;
  try {
    const identifier = email ?? loginId; // support either field
    const { user, accessToken, refreshToken } = await authService.loginUser(identifier, password);

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.json({
      success: true,
      accessToken,
      expiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || "15m",
      user: { id: user.id, email: user.email, role: user.role, name: user.name },
    });
  } catch (err: any) {
    next(createHttpError(401, err.message));
  }
};

export const refreshToken = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies.refreshToken ?? req.body.refreshToken;
    if (!token) throw createHttpError(401, "Missing refresh token");

    const payload = verifyRefreshToken(token) as any;
    if (!payload?.id) throw createHttpError(401, "Invalid refresh token");

    const user = await prisma.user.findUnique({ where: { id: payload.id } });
    if (!user) throw createHttpError(401, "User not found");

    const accessToken = signAccessToken({ id: user.id, role: user.role });
    res.json({ success: true, accessToken });
  } catch (err: any) {
    next(createHttpError(401, err.message ?? "Invalid refresh token"));
  }
};

export const logout = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    res.clearCookie("refreshToken");
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

export const me = async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ success: false, message: "No auth header", user: null });
    }

    const parts = authHeader.split(" ");
    if (parts.length !== 2) {
      return res.status(401).json({ success: false, message: "Invalid auth header", user: null });
    }

    const token = parts[1];
    const payload = verifyAccessToken(token) as any;
    const user = await prisma.user.findUnique({
      where: { id: payload.id },
      select: { id: true, email: true, name: true, role: true },
    });

    res.json({ success: true, user });
  } catch {
    res.status(401).json({ success: false, message: "Invalid or expired token", user: null });
  }
};
