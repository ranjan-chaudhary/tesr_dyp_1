"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = void 0;
const logger_1 = require("../utils/logger");
const errorHandler = (err, req, res, next) => {
    logger_1.logger.error({ err });
    const status = err.status || 500;
    res.status(status).json({
        success: false,
        message: err.message || "Internal Server Error"
    });
};
exports.errorHandler = errorHandler;
