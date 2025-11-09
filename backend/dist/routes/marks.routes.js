"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const marks_controller_1 = require("../controllers/marks.controller");
const router = (0, express_1.Router)();
router.get("/", auth_middleware_1.requireAuth, marks_controller_1.listMarks);
router.post("/", auth_middleware_1.requireAuth, marks_controller_1.createMark);
exports.default = router;
