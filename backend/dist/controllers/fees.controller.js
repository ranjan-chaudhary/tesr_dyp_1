"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.recordPayment = exports.allocateFeeToStudent = exports.createFee = exports.getAllFees = exports.getStudentFees = exports.getAllFeeAlerts = exports.getFeeAlerts = void 0;
const prisma_1 = require("../db/prisma");
const logger_1 = require("../utils/logger");
/**
 * Get fee alerts for the authenticated user
 */
const getFeeAlerts = async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }
        // Get days ahead to check (default: 7 days)
        const daysAhead = parseInt(req.query.daysAhead) || 7;
        const today = new Date();
        const futureDate = new Date();
        futureDate.setDate(today.getDate() + daysAhead);
        // Get student record for this user
        const student = await prisma_1.prisma.student.findUnique({
            where: { userId },
            include: { user: true },
        });
        if (!student) {
            return res.json({ success: true, data: [] });
        }
        // Get existing fee alerts for this student
        const alerts = await prisma_1.prisma.feeAlert.findMany({
            where: {
                studentId: student.id,
                dueDate: {
                    lte: futureDate, // Due on or before futureDate
                },
                acknowledged: false, // Only unacknowledged alerts
            },
            include: {
                allocation: {
                    include: {
                        fee: true,
                    },
                },
            },
            orderBy: { dueDate: "asc" },
        });
        logger_1.logger.info(`[getFeeAlerts] Found ${alerts.length} alerts for student ${student.id}`);
        return res.json({ success: true, data: alerts });
    }
    catch (error) {
        logger_1.logger.error("[getFeeAlerts] error", { error });
        return res.status(500).json({ success: false, message: "Failed to fetch fee alerts" });
    }
};
exports.getFeeAlerts = getFeeAlerts;
/**
 * Get all fee alerts for admin (all students)
 */
const getAllFeeAlerts = async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }
        const daysAhead = parseInt(req.query.daysAhead) || 7;
        const today = new Date();
        const futureDate = new Date();
        futureDate.setDate(today.getDate() + daysAhead);
        // Get all students with active fee allocations
        const students = await prisma_1.prisma.student.findMany({
            include: {
                user: true,
                feeAllocations: {
                    where: { status: "active" },
                    include: {
                        fee: true,
                        payments: true,
                    },
                },
            },
        });
        const allAlerts = [];
        for (const student of students) {
            for (const allocation of student.feeAllocations) {
                if (allocation.dueDate) {
                    const dueDate = new Date(allocation.dueDate);
                    const daysUntilDue = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                    const totalPaid = allocation.payments
                        .filter(p => p.status === "completed")
                        .reduce((sum, p) => sum + p.amount, 0);
                    const remainingAmount = allocation.totalAmount - totalPaid;
                    if (remainingAmount > 0) {
                        if (dueDate < today) {
                            allAlerts.push({
                                id: allocation.id,
                                alertType: "overdue",
                                message: `Fee payment is overdue by ${Math.abs(daysUntilDue)} days`,
                                amount: remainingAmount,
                                dueDate: allocation.dueDate,
                                allocation: {
                                    fee: allocation.fee
                                },
                                student: {
                                    id: student.id,
                                    name: student.name,
                                    rollNo: student.rollNo,
                                    user: student.user
                                },
                                daysBeforeDue: Math.abs(daysUntilDue),
                            });
                        }
                        else if (dueDate <= futureDate) {
                            allAlerts.push({
                                id: allocation.id,
                                alertType: "upcoming_due_date",
                                message: `Fee payment due in ${daysUntilDue} days`,
                                amount: remainingAmount,
                                dueDate: allocation.dueDate,
                                allocation: {
                                    fee: allocation.fee
                                },
                                student: {
                                    id: student.id,
                                    name: student.name,
                                    rollNo: student.rollNo,
                                    user: student.user
                                },
                                daysBeforeDue: daysUntilDue,
                            });
                        }
                    }
                }
            }
        }
        return res.json({
            success: true,
            data: allAlerts,
            count: allAlerts.length,
            summary: {
                overdue: allAlerts.filter(a => a.alertType === "overdue").length,
                upcoming: allAlerts.filter(a => a.alertType === "upcoming_due_date").length,
            },
        });
    }
    catch (error) {
        logger_1.logger.error("[getAllFeeAlerts] error", { error });
        return res.status(500).json({ success: false, message: "Failed to fetch fee alerts" });
    }
};
exports.getAllFeeAlerts = getAllFeeAlerts;
/**
 * Get all fee allocations for a student
 */
const getStudentFees = async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }
        const student = await prisma_1.prisma.student.findUnique({
            where: { userId },
            include: {
                feeAllocations: {
                    include: {
                        fee: true,
                        payments: true,
                    },
                    orderBy: { dueDate: "asc" },
                },
            },
        });
        if (!student) {
            return res.json({ success: true, data: [] });
        }
        const feesWithStatus = student.feeAllocations.map(allocation => {
            const totalPaid = allocation.payments
                .filter(p => p.status === "completed")
                .reduce((sum, p) => sum + p.amount, 0);
            const remaining = allocation.totalAmount - totalPaid;
            const today = new Date();
            const dueDate = new Date(allocation.dueDate);
            let status = "paid";
            if (remaining > 0) {
                status = dueDate < today ? "overdue" : "pending";
            }
            return {
                ...allocation,
                totalPaid,
                remaining,
                status,
                percentage: (totalPaid / allocation.totalAmount) * 100,
            };
        });
        return res.json({ success: true, data: feesWithStatus });
    }
    catch (error) {
        logger_1.logger.error("[getStudentFees] error", { error });
        return res.status(500).json({ success: false, message: "Failed to fetch fees" });
    }
};
exports.getStudentFees = getStudentFees;
/**
 * Get all fee structures
 */
const getAllFees = async (req, res) => {
    try {
        const fees = await prisma_1.prisma.fee.findMany({
            orderBy: { createdAt: "desc" },
        });
        return res.json({ success: true, data: fees });
    }
    catch (error) {
        logger_1.logger.error("[getAllFees] error", { error });
        return res.status(500).json({ success: false, message: "Failed to fetch fees" });
    }
};
exports.getAllFees = getAllFees;
/**
 * Create a new fee structure
 */
const createFee = async (req, res) => {
    try {
        const { title, description, academicYear, totalAmount, breakdown } = req.body;
        const fee = await prisma_1.prisma.fee.create({
            data: {
                title,
                description,
                academicYear,
                totalAmount: parseFloat(totalAmount),
                breakdown: breakdown || undefined,
            },
        });
        return res.status(201).json({ success: true, data: fee });
    }
    catch (error) {
        logger_1.logger.error("[createFee] error", { error });
        return res.status(500).json({ success: false, message: "Failed to create fee" });
    }
};
exports.createFee = createFee;
/**
 * Allocate fee to a student
 */
const allocateFeeToStudent = async (req, res) => {
    try {
        const { studentId, feeId, totalAmount, dueDate, installments, notes } = req.body;
        logger_1.logger.info("[allocateFeeToStudent] Starting allocation", { studentId, feeId, totalAmount, dueDate });
        const allocation = await prisma_1.prisma.feeAllocation.create({
            data: {
                studentId,
                feeId,
                totalAmount: parseFloat(totalAmount),
                dueDate: new Date(dueDate),
                installments: parseInt(installments) || 1,
                notes,
            },
            include: {
                fee: true,
                student: {
                    include: { user: true },
                },
            },
        });
        logger_1.logger.info("[allocateFeeToStudent] Allocation created", { allocationId: allocation.id });
        // Create initial fee alert for the student
        try {
            await createFeeAlert(studentId, allocation.id, "upcoming_due_date", new Date(dueDate), parseFloat(totalAmount), 7);
            logger_1.logger.info("[allocateFeeToStudent] Fee alert created successfully");
        }
        catch (alertError) {
            logger_1.logger.error("[allocateFeeToStudent] Failed to create alert", { alertError });
            // Don't fail the allocation if alert creation fails
        }
        return res.status(201).json({ success: true, data: allocation });
    }
    catch (error) {
        logger_1.logger.error("[allocateFeeToStudent] error", { error });
        return res.status(500).json({ success: false, message: "Failed to allocate fee" });
    }
};
exports.allocateFeeToStudent = allocateFeeToStudent;
/**
 * Record a fee payment
 */
const recordPayment = async (req, res) => {
    try {
        const { studentId, allocationId, amount, paymentMethod, transactionId, notes } = req.body;
        const payment = await prisma_1.prisma.feePayment.create({
            data: {
                studentId,
                allocationId,
                amount: parseFloat(amount),
                paymentMethod,
                transactionId,
                notes,
            },
            include: {
                allocation: true,
            },
        });
        return res.status(201).json({ success: true, data: payment });
    }
    catch (error) {
        logger_1.logger.error("[recordPayment] error", { error });
        return res.status(500).json({ success: false, message: "Failed to record payment" });
    }
};
exports.recordPayment = recordPayment;
/**
 * Helper function to create fee alerts
 */
const createFeeAlert = async (studentId, allocationId, alertType, dueDate, amount, daysBeforeDue) => {
    try {
        logger_1.logger.info("[createFeeAlert] Starting alert creation", { studentId, allocationId, alertType, amount });
        // Check if alert already exists to avoid duplicates
        const existingAlert = await prisma_1.prisma.feeAlert.findFirst({
            where: {
                studentId,
                allocationId,
                alertType,
                acknowledged: false,
            },
        });
        if (existingAlert) {
            logger_1.logger.info("[createFeeAlert] Alert already exists, skipping");
            return; // Avoid duplicate alerts
        }
        let message = "";
        if (alertType === "upcoming_due_date") {
            message = `Your fee of ₹${amount} is due in ${daysBeforeDue} days on ${dueDate.toDateString()}.`;
        }
        else if (alertType === "overdue") {
            message = `Your fee of ₹${amount} was due on ${dueDate.toDateString()} and is now overdue.`;
        }
        else {
            message = `Fee alert: ₹${amount} due on ${dueDate.toDateString()}.`;
        }
        const alert = await prisma_1.prisma.feeAlert.create({
            data: {
                studentId,
                allocationId,
                alertType,
                message,
                dueDate,
                amount,
                daysBeforeDue,
            },
        });
        logger_1.logger.info(`[createFeeAlert] Created fee alert for student ${studentId}`, {
            alertId: alert.id,
            alertType,
            amount,
            dueDate,
            daysBeforeDue,
        });
    }
    catch (error) {
        logger_1.logger.error("[createFeeAlert] error", { error });
        // Don't throw error to avoid breaking the main allocation process
    }
};
