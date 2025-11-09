"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const fees_controller_1 = require("../controllers/fees.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const router = (0, express_1.Router)();
// All routes require authentication
router.use(auth_middleware_1.requireAuth);
// Student routes
router.get("/alerts/my", fees_controller_1.getFeeAlerts); // Get my fee alerts
router.get("/my", fees_controller_1.getStudentFees); // Get my fees
// Admin/Teacher routes
router.get("/alerts/all", (0, auth_middleware_1.requireRole)(["ADMIN"]), fees_controller_1.getAllFeeAlerts); // Get all fee alerts
// Fee management routes (Admin only)
router.get("/", (0, auth_middleware_1.requireRole)(["ADMIN"]), fees_controller_1.getAllFees); // Get all fee structures
router.post("/", (0, auth_middleware_1.requireRole)(["ADMIN"]), fees_controller_1.createFee); // Create fee structure
router.post("/allocate", (0, auth_middleware_1.requireRole)(["ADMIN"]), fees_controller_1.allocateFeeToStudent); // Allocate fee to student
router.post("/payment", (0, auth_middleware_1.requireRole)(["ADMIN"]), fees_controller_1.recordPayment); // Record payment
exports.default = router;
