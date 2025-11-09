import { Router } from "express";
import {
  getFeeAlerts,
  getAllFeeAlerts,
  getStudentFees,
  getAllFees,
  createFee,
  allocateFeeToStudent,
  recordPayment,
} from "../controllers/fees.controller";
import { requireAuth, requireRole } from "../middlewares/auth.middleware";

const router = Router();

// All routes require authentication
router.use(requireAuth);

// Student routes
router.get("/alerts/my", getFeeAlerts); // Get my fee alerts
router.get("/my", getStudentFees); // Get my fees

// Admin/Teacher routes
router.get("/alerts/all", requireRole(["ADMIN"]), getAllFeeAlerts); // Get all fee alerts

// Fee management routes (Admin only)
router.get("/", requireRole(["ADMIN"]), getAllFees); // Get all fee structures
router.post("/", requireRole(["ADMIN"]), createFee); // Create fee structure
router.post("/allocate", requireRole(["ADMIN"]), allocateFeeToStudent); // Allocate fee to student
router.post("/payment", requireRole(["ADMIN"]), recordPayment); // Record payment

export default router;

