"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateBody = void 0;
const http_errors_1 = __importDefault(require("http-errors"));
const validateBody = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
        const issues = result.error.flatten();
        return next((0, http_errors_1.default)(400, "Validation failed: " + JSON.stringify(issues)));
    }
    req.body = result.data;
    next();
};
exports.validateBody = validateBody;
