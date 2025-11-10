import { Router } from "express";
import { requireAuth, requireRole } from "../middlewares/auth.middleware";
import { noticesController } from "../controllers/notices.controller";

const router = Router();

router.use(requireAuth);

// Visible to current user
router.get("/", noticesController.listMine);

// Admin create/delete
router.post("/", requireRole(["ADMIN"]), noticesController.create);
router.delete("/:id", requireRole(["ADMIN"]), noticesController.remove);

export default router;


