"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.me = exports.logout = exports.refreshToken = exports.login = exports.register = void 0;
const authService = __importStar(require("../services/auth.service"));
const http_errors_1 = __importDefault(require("http-errors"));
const prisma_1 = require("../db/prisma");
const jwt_util_1 = require("../utils/jwt.util");
const register = async (req, res, next) => {
    const { email, password, name, role } = req.body;
    try {
        const user = await authService.registerUser(email, password, name, role);
        res.status(201).json({
            success: true,
            user: { id: user.id, email: user.email, role: user.role },
        });
    }
    catch (err) {
        next((0, http_errors_1.default)(400, err.message));
    }
};
exports.register = register;
const login = async (req, res, next) => {
    const { email, loginId, password } = req.body;
    try {
        const identifier = email ?? loginId; // support either field
        const { user, accessToken, refreshToken } = await authService.loginUser(identifier, password);
        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        });
        res.json({
            success: true,
            accessToken,
            expiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || "15m",
            user: { id: user.id, email: user.email, role: user.role, name: user.name },
        });
    }
    catch (err) {
        next((0, http_errors_1.default)(401, err.message));
    }
};
exports.login = login;
const refreshToken = async (req, res, next) => {
    try {
        const token = req.cookies.refreshToken ?? req.body.refreshToken;
        if (!token)
            throw (0, http_errors_1.default)(401, "Missing refresh token");
        const payload = (0, jwt_util_1.verifyRefreshToken)(token);
        if (!payload?.id)
            throw (0, http_errors_1.default)(401, "Invalid refresh token");
        const user = await prisma_1.prisma.user.findUnique({ where: { id: payload.id } });
        if (!user)
            throw (0, http_errors_1.default)(401, "User not found");
        const accessToken = (0, jwt_util_1.signAccessToken)({ id: user.id, role: user.role });
        res.json({ success: true, accessToken });
    }
    catch (err) {
        next((0, http_errors_1.default)(401, err.message ?? "Invalid refresh token"));
    }
};
exports.refreshToken = refreshToken;
const logout = async (_req, res, next) => {
    try {
        res.clearCookie("refreshToken");
        res.json({ success: true });
    }
    catch (err) {
        next(err);
    }
};
exports.logout = logout;
const me = async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            return res.status(401).json({ success: false, message: "No auth header", user: null });
        }
        const parts = authHeader.split(" ");
        if (parts.length !== 2) {
            return res.status(401).json({ success: false, message: "Invalid auth header", user: null });
        }
        const token = parts[1];
        const payload = (0, jwt_util_1.verifyAccessToken)(token);
        const user = await prisma_1.prisma.user.findUnique({
            where: { id: payload.id },
            select: { id: true, email: true, name: true, role: true },
        });
        res.json({ success: true, user });
    }
    catch {
        res.status(401).json({ success: false, message: "Invalid or expired token", user: null });
    }
};
exports.me = me;
