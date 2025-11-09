import { Router } from 'express';
import { quizController } from '../controllers/quiz.controller';
import { requireAuth, requireRole } from '../middlewares/auth.middleware';

const router = Router();

router.use(requireAuth);

// Teacher/Admin routes
router.post('/generate-from-notes', requireRole(['TEACHER', 'ADMIN']), quizController.generateFromNotes);
router.post('/:quizId/publish', requireRole(['TEACHER', 'ADMIN']), quizController.publishQuiz);
router.get('/teacher/:teacherId', requireRole(['TEACHER', 'ADMIN']), quizController.getTeacherQuizzes);
router.get('/teacher/me', requireRole(['TEACHER', 'ADMIN']), quizController.getMyQuizzes);
router.delete('/:quizId', requireRole(['TEACHER', 'ADMIN']), quizController.deleteQuiz);

// Student/general routes
router.get('/', requireRole(['STUDENT', 'TEACHER', 'ADMIN']), quizController.listForStudent);
router.get('/list-for-student', requireRole(['STUDENT', 'TEACHER', 'ADMIN']), quizController.listForStudent);
// Allow any authenticated user to hit submit; controller will strictly verify student ownership
router.post('/submit', requireAuth, quizController.submitQuiz);
router.get('/:quizId/student-result', requireRole(['STUDENT']), quizController.getStudentQuizResult);
router.get('/:quizId/results', requireRole(['TEACHER', 'ADMIN']), quizController.getResults);
router.get('/:quizId', requireRole(['TEACHER', 'STUDENT', 'ADMIN']), quizController.getQuizById);

export default router;
