"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const events_controller_1 = require("../controllers/events.controller");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.requireAuth);
// Visible to current user
router.get("/", events_controller_1.eventsController.listMine);
// Admin create/delete
router.post("/", (0, auth_middleware_1.requireRole)(["ADMIN"]), events_controller_1.eventsController.create);
router.delete("/:id", (0, auth_middleware_1.requireRole)(["ADMIN"]), events_controller_1.eventsController.remove);
exports.default = router;
