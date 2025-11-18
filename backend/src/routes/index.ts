// backend/src/routes/index.ts
import { Router } from "express";

import authRoutes from "./auth.routes";
import studentsRoutes from "./students.routes";
import teachersRoutes from "./teachers.routes";
import examsRoutes from "./exams.routes";
import questionsRoutes from "./questions.routes";
import marksRoutes from "./marks.routes";
import attendanceRoutes from "./attendance.routes";
import notesRoutes from "./notes.routes";
import quizRoutes from "./quiz.routes";
import activityRoutes from "./activity.routes";
import feesRoutes from "./fees.routes";
import classesRoutes from "./classes.routes";
import eventsRoutes from "./events.routes";
import noticesRoutes from "./notices.routes";
import timetableRoutes from "./timetable.routes";

const router = Router();

router.use("/auth", authRoutes);
router.use("/students", studentsRoutes);
router.use("/teachers", teachersRoutes);
router.use("/exams", examsRoutes);
router.use("/exam-questions", questionsRoutes);
router.use("/marks", marksRoutes);
router.use("/attendance", attendanceRoutes);
router.use("/notes", notesRoutes);
router.use("/quizzes", quizRoutes);
router.use("/activities", activityRoutes);
router.use("/fees", feesRoutes);
router.use("/classes", classesRoutes);
router.use("/events", eventsRoutes);
router.use("/notices", noticesRoutes);
router.use("/timetable", timetableRoutes);

export default router;
