"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const router = (0, express_1.Router)();
/**
 * @route GET /api/students
 * @desc Get all students
 */
router.get("/", async (req, res) => {
    try {
        // TODO: Replace with DB query (e.g., Prisma)
        const students = [
            { id: 1, name: "Alice", email: "alice@example.com" },
            { id: 2, name: "Bob", email: "bob@example.com" }
        ];
        res.json({ success: true, data: students });
    }
    catch (error) {
        res.status(500).json({ success: false, error: "Failed to fetch students" });
    }
});
/**
 * @route GET /api/students/:id
 * @desc Get a single student by ID
 */
router.get("/:id", async (req, res) => {
    try {
        const { id } = req.params;
        // TODO: Replace with DB query
        const student = { id: Number(id), name: "Alice", email: "alice@example.com" };
        if (!student) {
            return res.status(404).json({ success: false, error: "Student not found" });
        }
        res.json({ success: true, data: student });
    }
    catch (error) {
        res.status(500).json({ success: false, error: "Failed to fetch student" });
    }
});
exports.default = router;
