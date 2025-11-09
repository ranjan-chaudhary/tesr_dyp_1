// backend/src/routes/activity.routes.ts
import { Router } from 'express';
import { activityController } from '../controllers/activity.controller';
import { requireAuth, requireRole } from '../middlewares/auth.middleware';

const router = Router();

// All routes require authentication
router.use(requireAuth);

// Create activity
router.post('/', activityController.createActivity);

// Get my activities
router.get('/', activityController.getMyActivities);

// Get activities for a specific quiz
router.get('/quiz/:quizId', requireRole(['TEACHER', 'ADMIN']), activityController.getQuizActivities);

// Get activity statistics
router.get('/stats', activityController.getActivityStats);

export default router;
