import { Router } from "express";
import { requireAuth, requireRole } from "../middlewares/auth.middleware";
import {
  getClassTeacherSubjectMap,
  getManualTimetableHandler,
  getStudentTimetableHandler,
  getTeacherTimetableHandler,
  getTimetableFilesHandler,
  listTimetableClasses,
  listTimetableSections,
  saveManualTimetableHandler,
  uploadTimetableFileHandler,
} from "../controllers/timetable.controller";

const router = Router();

router.use(requireAuth);

router.get("/teacher/me", requireRole(["TEACHER", "ADMIN"]), getTeacherTimetableHandler);
router.get("/student/me", requireRole(["STUDENT", "ADMIN"]), getStudentTimetableHandler);

router.get("/manual", requireRole(["ADMIN"]), getManualTimetableHandler);
router.post("/manual", requireRole(["ADMIN"]), saveManualTimetableHandler);

router.get("/files", requireRole(["ADMIN"]), getTimetableFilesHandler);
router.post("/upload", requireRole(["ADMIN"]), uploadTimetableFileHandler);

router.get("/classes", requireRole(["ADMIN"]), listTimetableClasses);
router.get("/classes/:classId/sections", requireRole(["ADMIN"]), listTimetableSections);
router.get("/classes/:classId/mappings", requireRole(["ADMIN"]), getClassTeacherSubjectMap);

export default router;


