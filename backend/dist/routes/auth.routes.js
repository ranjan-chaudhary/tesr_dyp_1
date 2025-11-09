"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_controller_1 = require("../controllers/auth.controller");
const validate_middleware_1 = require("../middlewares/validate.middleware");
const auth_validator_1 = require("../validators/auth.validator");
const router = (0, express_1.Router)();
router.post("/register", (0, validate_middleware_1.validateBody)(auth_validator_1.registerSchema), auth_controller_1.register);
router.post("/login", (0, validate_middleware_1.validateBody)(auth_validator_1.loginSchema), auth_controller_1.login);
router.post("/refresh", auth_controller_1.refreshToken); // uses httpOnly cookie or body
router.post("/logout", auth_controller_1.logout);
router.get("/me", auth_controller_1.me);
exports.default = router;
