import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware";
import { listAttendance, markAttendance, updateAttendance, deleteAttendance } from "../controllers/attendance.controller";

const router = Router();

router.get("/", requireAuth, listAttendance);
router.post("/", requireAuth, markAttendance);
router.put("/:id", requireAuth, updateAttendance);
router.delete("/:id", requireAuth, deleteAttendance);

export default router;
