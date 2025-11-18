"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const auth_middleware_1 = require("../middlewares/auth.middleware");
const questions_controller_1 = require("../controllers/questions.controller");
const router = (0, express_1.Router)();
const upload = (0, multer_1.default)({ storage: multer_1.default.memoryStorage() });
// More specific routes first
router.get("/teacher/:teacherId", auth_middleware_1.requireAuth, questions_controller_1.getQuestionsByTeacher);
router.get("/", auth_middleware_1.requireAuth, questions_controller_1.listQuestions);
router.post("/", auth_middleware_1.requireAuth, (0, auth_middleware_1.requireRole)(["TEACHER", "ADMIN"]), questions_controller_1.createQuestion);
router.post("/upload", auth_middleware_1.requireAuth, (0, auth_middleware_1.requireRole)(["TEACHER", "ADMIN"]), upload.single("file"), questions_controller_1.uploadQuestions);
exports.default = router;
