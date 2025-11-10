import { Router } from "express";
import { requireAuth, requireRole } from "../middlewares/auth.middleware";
import { eventsController } from "../controllers/events.controller";

const router = Router();

router.use(requireAuth);

// Visible to current user
router.get("/", eventsController.listMine);

// Admin create/delete
router.post("/", requireRole(["ADMIN"]), eventsController.create);
router.delete("/:id", requireRole(["ADMIN"]), eventsController.remove);

export default router;


