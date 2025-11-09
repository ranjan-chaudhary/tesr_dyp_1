"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// backend/src/routes/activity.routes.ts
const express_1 = require("express");
const activity_controller_1 = require("../controllers/activity.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const router = (0, express_1.Router)();
// All routes require authentication
router.use(auth_middleware_1.requireAuth);
// Create activity
router.post('/', activity_controller_1.activityController.createActivity);
// Get my activities
router.get('/', activity_controller_1.activityController.getMyActivities);
// Get activities for a specific quiz
router.get('/quiz/:quizId', (0, auth_middleware_1.requireRole)(['TEACHER', 'ADMIN']), activity_controller_1.activityController.getQuizActivities);
// Get activity statistics
router.get('/stats', activity_controller_1.activityController.getActivityStats);
exports.default = router;
