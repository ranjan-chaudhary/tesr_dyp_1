// backend/src/controllers/activity.controller.ts
import { Request, Response } from "express";
import { prisma } from "../db/prisma";
import { logger } from "../utils/logger";

interface AuthUser {
  id: string;
  role?: string;
  [k: string]: any;
}

interface AuthRequest extends Request {
  user?: AuthUser;
}

export class ActivityController {
  // Create a new activity
  async createActivity(req: AuthRequest, res: Response) {
    try {
      const authedUserId = req.user?.id;
      if (!authedUserId) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      const { type, description, metadata, quizId, materialId } = req.body;

      if (!type || !description) {
        return res.status(400).json({ 
          success: false, 
          message: "Type and description are required" 
        });
      }

      const activity = await (prisma as any).activity.create({
        data: {
          type,
          description,
          metadata: metadata || null,
          userId: authedUserId,
          quizId: quizId || null,
          materialId: materialId || null,
        },
        include: {
          user: {
            select: { id: true, name: true, email: true, role: true }
          },
          quiz: {
            select: { id: true, title: true, subject: true, class: true }
          },
          material: {
            select: { id: true, title: true, subject: true }
          }
        }
      });

      return res.status(201).json({
        success: true,
        data: activity,
        message: "Activity recorded successfully"
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error("[createActivity] error", { message });
      return res.status(500).json({ success: false, message });
    }
  }

  // Get all activities for the authenticated user
  async getMyActivities(req: AuthRequest, res: Response) {
    try {
      const authedUserId = req.user?.id;
      if (!authedUserId) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      const { type, limit = 50, offset = 0 } = req.query;

      const whereClause: any = { userId: authedUserId };
      if (type) {
        whereClause.type = type;
      }

      const activities = await (prisma as any).activity.findMany({
        where: whereClause,
        include: {
          user: {
            select: { id: true, name: true, email: true, role: true }
          },
          quiz: {
            select: { id: true, title: true, subject: true, class: true }
          },
          material: {
            select: { id: true, title: true, subject: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: Number(limit),
        skip: Number(offset)
      });

      const total = await (prisma as any).activity.count({
        where: whereClause
      });

      return res.json({
        success: true,
        data: activities,
        pagination: {
          total,
          limit: Number(limit),
          offset: Number(offset),
          hasMore: Number(offset) + activities.length < total
        },
        message: "Activities retrieved successfully"
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error("[getMyActivities] error", { message });
      return res.status(500).json({ success: false, message });
    }
  }

  // Get activities for a specific quiz
  async getQuizActivities(req: AuthRequest, res: Response) {
    try {
      const authedUserId = req.user?.id;
      if (!authedUserId) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      const { quizId } = req.params;
      if (!quizId) {
        return res.status(400).json({ success: false, message: "Quiz ID is required" });
      }

      // Verify the user has access to this quiz
      const quiz = await (prisma as any).quiz.findFirst({
        where: { 
          id: quizId,
          teacher: { userId: authedUserId }
        }
      });

      if (!quiz) {
        return res.status(404).json({ 
          success: false, 
          message: "Quiz not found or access denied" 
        });
      }

      const activities = await (prisma as any).activity.findMany({
        where: { quizId },
        include: {
          user: {
            select: { id: true, name: true, email: true, role: true }
          },
          quiz: {
            select: { id: true, title: true, subject: true, class: true }
          },
          material: {
            select: { id: true, title: true, subject: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      return res.json({
        success: true,
        data: activities,
        message: "Quiz activities retrieved successfully"
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error("[getQuizActivities] error", { message });
      return res.status(500).json({ success: false, message });
    }
  }

  // Get activity statistics
  async getActivityStats(req: AuthRequest, res: Response) {
    try {
      const authedUserId = req.user?.id;
      if (!authedUserId) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      const { days = 30 } = req.query;
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - Number(days));

      const stats = await (prisma as any).activity.groupBy({
        by: ['type'],
        where: {
          userId: authedUserId,
          createdAt: {
            gte: startDate
          }
        },
        _count: {
          type: true
        }
      });

      const totalActivities = await (prisma as any).activity.count({
        where: {
          userId: authedUserId,
          createdAt: {
            gte: startDate
          }
        }
      });

      return res.json({
        success: true,
        data: {
          totalActivities,
          activitiesByType: stats,
          period: `${days} days`
        },
        message: "Activity statistics retrieved successfully"
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error("[getActivityStats] error", { message });
      return res.status(500).json({ success: false, message });
    }
  }
}

export const activityController: any = new ActivityController();
