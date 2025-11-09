"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const quiz_controller_1 = require("../controllers/quiz.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.requireAuth);
// Teacher/Admin routes
router.post('/generate-from-notes', (0, auth_middleware_1.requireRole)(['TEACHER', 'ADMIN']), quiz_controller_1.quizController.generateFromNotes);
router.post('/:quizId/publish', (0, auth_middleware_1.requireRole)(['TEACHER', 'ADMIN']), quiz_controller_1.quizController.publishQuiz);
router.get('/teacher/:teacherId', (0, auth_middleware_1.requireRole)(['TEACHER', 'ADMIN']), quiz_controller_1.quizController.getTeacherQuizzes);
router.get('/teacher/me', (0, auth_middleware_1.requireRole)(['TEACHER', 'ADMIN']), quiz_controller_1.quizController.getMyQuizzes);
router.delete('/:quizId', (0, auth_middleware_1.requireRole)(['TEACHER', 'ADMIN']), quiz_controller_1.quizController.deleteQuiz);
// Student/general routes
router.get('/', (0, auth_middleware_1.requireRole)(['STUDENT', 'TEACHER', 'ADMIN']), quiz_controller_1.quizController.listForStudent);
router.get('/list-for-student', (0, auth_middleware_1.requireRole)(['STUDENT', 'TEACHER', 'ADMIN']), quiz_controller_1.quizController.listForStudent);
// Allow any authenticated user to hit submit; controller will strictly verify student ownership
router.post('/submit', auth_middleware_1.requireAuth, quiz_controller_1.quizController.submitQuiz);
router.get('/:quizId/student-result', (0, auth_middleware_1.requireRole)(['STUDENT']), quiz_controller_1.quizController.getStudentQuizResult);
router.get('/:quizId/results', (0, auth_middleware_1.requireRole)(['TEACHER', 'ADMIN']), quiz_controller_1.quizController.getResults);
router.get('/:quizId', (0, auth_middleware_1.requireRole)(['TEACHER', 'STUDENT', 'ADMIN']), quiz_controller_1.quizController.getQuizById);
exports.default = router;
