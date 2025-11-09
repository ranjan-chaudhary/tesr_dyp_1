"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loginSchema = exports.registerSchema = void 0;
const zod_1 = require("zod");
exports.registerSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(6),
    name: zod_1.z.string().optional(),
    role: zod_1.z.enum(["STUDENT", "TEACHER", "ADMIN"]).optional()
});
exports.loginSchema = zod_1.z.object({
    // Accept either email or loginId (email format) to be flexible with clients
    email: zod_1.z.string().email().optional(),
    loginId: zod_1.z.string().email().optional(),
    password: zod_1.z.string().min(6)
}).refine((data) => !!data.email || !!data.loginId, {
    message: "Either email or loginId is required",
    path: ["email"],
});
