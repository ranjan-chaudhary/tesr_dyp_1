"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const teachers_controller_1 = require("../controllers/teachers.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const router = (0, express_1.Router)();
router.get("/", auth_middleware_1.requireAuth, teachers_controller_1.listTeachers);
router.get("/me/classes", auth_middleware_1.requireAuth, (0, auth_middleware_1.requireRole)(["TEACHER", "ADMIN"]), teachers_controller_1.getMyClasses);
router.get("/:teacherId/students", auth_middleware_1.requireAuth, teachers_controller_1.getMyStudents); // More specific route first
router.get("/:id", auth_middleware_1.requireAuth, teachers_controller_1.getTeacher);
router.post("/", auth_middleware_1.requireAuth, (0, auth_middleware_1.requireRole)(["ADMIN"]), teachers_controller_1.createTeacher);
router.put("/:id", auth_middleware_1.requireAuth, (0, auth_middleware_1.requireRole)(["ADMIN"]), teachers_controller_1.updateTeacher);
router.delete("/:id", auth_middleware_1.requireAuth, (0, auth_middleware_1.requireRole)(["ADMIN"]), teachers_controller_1.deleteTeacher);
exports.default = router;
