"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyRefreshToken = exports.verifyAccessToken = exports.signRefreshToken = exports.signAccessToken = void 0;
// backend/src/utils/jwt.util.ts
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const config_1 = require("../config");
const accessSecret = config_1.JWT_ACCESS_SECRET;
const refreshSecret = config_1.JWT_REFRESH_SECRET;
const signAccessToken = (payload) => {
    const opts = { expiresIn: config_1.ACCESS_TOKEN_EXPIRES_IN };
    return jsonwebtoken_1.default.sign(payload, accessSecret, opts);
};
exports.signAccessToken = signAccessToken;
const signRefreshToken = (payload) => {
    const opts = { expiresIn: config_1.REFRESH_TOKEN_EXPIRES_IN };
    return jsonwebtoken_1.default.sign(payload, refreshSecret, opts);
};
exports.signRefreshToken = signRefreshToken;
const verifyAccessToken = (token) => {
    return jsonwebtoken_1.default.verify(token, accessSecret);
};
exports.verifyAccessToken = verifyAccessToken;
const verifyRefreshToken = (token) => {
    return jsonwebtoken_1.default.verify(token, refreshSecret);
};
exports.verifyRefreshToken = verifyRefreshToken;
