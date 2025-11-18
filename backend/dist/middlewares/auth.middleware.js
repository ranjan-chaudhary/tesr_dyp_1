"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireRole = exports.requireAuth = void 0;
const http_errors_1 = __importDefault(require("http-errors"));
const prisma_1 = require("../db/prisma");
const jwt_util_1 = require("../utils/jwt.util");
const requireAuth = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader)
        return next((0, http_errors_1.default)(401, "Missing Authorization header"));
    const parts = authHeader.split(" ");
    if (parts.length !== 2 || parts[0] !== "Bearer")
        return next((0, http_errors_1.default)(401, "Invalid Authorization header"));
    const token = parts[1];
    try {
        const payload = (0, jwt_util_1.verifyAccessToken)(token);
        console.log('[requireAuth] Token payload:', payload);
        const user = await prisma_1.prisma.user.findUnique({ where: { id: payload.id } });
        if (!user)
            return next((0, http_errors_1.default)(401, "User not found"));
        console.log('[requireAuth] User from database:', { id: user.id, email: user.email, role: user.role });
        const effectiveRole = String(payload?.role || user.role || '').toUpperCase();
        req.user = { id: user.id, email: user.email, role: effectiveRole };
        next();
    }
    catch (err) {
        next((0, http_errors_1.default)(401, "Invalid or expired token"));
    }
};
exports.requireAuth = requireAuth;
const requireRole = (roles) => {
    return (req, res, next) => {
        if (!req.user)
            return next((0, http_errors_1.default)(401, "Not authenticated"));
        // Normalize role to uppercase to accept tokens/users saved as 'student' or 'Student'
        const userRole = String(req.user.role || '').toUpperCase();
        console.log('[requireRole] Checking authorization:');
        console.log('[requireRole] User role from token:', req.user.role);
        console.log('[requireRole] Normalized role:', userRole);
        console.log('[requireRole] Required roles:', roles);
        console.log('[requireRole] Access granted:', roles.includes(userRole));
        if (!roles.includes(userRole))
            return next((0, http_errors_1.default)(403, "Forbidden"));
        next();
    };
};
exports.requireRole = requireRole;
