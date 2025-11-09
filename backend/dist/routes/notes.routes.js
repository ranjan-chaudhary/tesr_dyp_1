"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const auth_middleware_1 = require("../middlewares/auth.middleware");
const notes_controller_1 = require("../controllers/notes.controller");
const prisma_1 = require("../db/prisma");
const router = (0, express_1.Router)();
const upload = (0, multer_1.default)({ storage: multer_1.default.memoryStorage() });
router.get("/", auth_middleware_1.requireAuth, notes_controller_1.listNotes);
/**
 * Get notes for a teacher.
 * Accepts either a Teacher.id or a User.id in :teacherId.
 * We resolve it to the correct Teacher.id before delegating to listNotes.
 */
router.get("/teacher/:teacherId", auth_middleware_1.requireAuth, async (req, res, next) => {
    try {
        const paramId = req.params.teacherId;
        // Try direct match on Teacher.id first
        let teacher = await prisma_1.prisma.teacher.findUnique({ where: { id: paramId } });
        // If that fails, treat param as a User.id and map to Teacher
        if (!teacher) {
            teacher = await prisma_1.prisma.teacher.findUnique({ where: { userId: paramId } });
        }
        if (!teacher) {
            return res.status(404).json({ success: false, message: "Teacher not found" });
        }
        // Inject the resolved Teacher.id as uploaderId for listNotes
        req.query.uploaderId = teacher.id;
        return (0, notes_controller_1.listNotes)(req, res, next);
    }
    catch (err) {
        next(err);
    }
});
/**
 * Get my notes (current authenticated teacher).
 * Safer for the frontend: no need to know Teacher.id vs User.id.
 */
router.get("/mine", auth_middleware_1.requireAuth, (0, auth_middleware_1.requireRole)(["TEACHER", "ADMIN"]), async (req, res, next) => {
    try {
        const userId = req.user?.id;
        const teacher = await prisma_1.prisma.teacher.findUnique({ where: { userId } });
        if (!teacher) {
            return res.status(403).json({ success: false, message: "Only teachers can list their notes" });
        }
        req.query.uploaderId = teacher.id;
        return (0, notes_controller_1.listNotes)(req, res, next);
    }
    catch (err) {
        next(err);
    }
});
router.post("/upload", auth_middleware_1.requireAuth, (0, auth_middleware_1.requireRole)(["TEACHER", "ADMIN"]), upload.single("file"), notes_controller_1.uploadNote);
router.delete("/:id", auth_middleware_1.requireAuth, (0, auth_middleware_1.requireRole)(["TEACHER", "ADMIN"]), notes_controller_1.deleteNote);
router.get("/:id/download", auth_middleware_1.requireAuth, notes_controller_1.downloadNote);
exports.default = router;
