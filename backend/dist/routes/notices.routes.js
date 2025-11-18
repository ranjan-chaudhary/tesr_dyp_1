"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const notices_controller_1 = require("../controllers/notices.controller");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.requireAuth);
// Visible to current user
router.get("/", notices_controller_1.noticesController.listMine);
// Admin create/delete
router.post("/", (0, auth_middleware_1.requireRole)(["ADMIN"]), notices_controller_1.noticesController.create);
router.delete("/:id", (0, auth_middleware_1.requireRole)(["ADMIN"]), notices_controller_1.noticesController.remove);
exports.default = router;
