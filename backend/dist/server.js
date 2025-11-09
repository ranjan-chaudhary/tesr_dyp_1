"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// backend/src/server.ts
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const dotenv_1 = __importDefault(require("dotenv"));
const logger_1 = require("./utils/logger");
/**
 * Load .env explicitly from project root (backend/.env) but be defensive:
 * - If explicit file doesn't exist, fall back to process.cwd()/.env
 * - Always log a redacted presence check for sensitive keys
 */
// Try explicit backend .env first
const explicitEnvPath = path_1.default.resolve(__dirname, "..", ".env");
let dotenvResult;
if (fs_1.default.existsSync(explicitEnvPath)) {
    dotenvResult = dotenv_1.default.config({ path: explicitEnvPath });
    logger_1.logger.info(`Loaded environment from explicit path: ${explicitEnvPath}`);
}
else {
    // fallback: look for .env at process.cwd()
    const fallbackEnvPath = path_1.default.resolve(process.cwd(), ".env");
    if (fs_1.default.existsSync(fallbackEnvPath)) {
        dotenvResult = dotenv_1.default.config({ path: fallbackEnvPath });
        logger_1.logger.info(`Explicit path missing; loaded environment from fallback path: ${fallbackEnvPath}`);
    }
    else {
        // Try default dotenv behavior (no path)
        dotenvResult = dotenv_1.default.config();
        logger_1.logger.warn("No explicit .env file found at backend/.env or project root .env — continuing with existing environment variables.");
    }
}
// Diagnostics (redacted sensitive values)
console.log("DEBUG: process.cwd():", process.cwd());
console.log("DEBUG: __dirname (server.ts):", __dirname);
console.log("DEBUG: explicitEnvPath:", explicitEnvPath);
console.log("DEBUG: explicit .env exists:", fs_1.default.existsSync(explicitEnvPath));
console.log("DEBUG: dotenv.config() result:", dotenvResult && (dotenvResult.error ? `ERROR: ${dotenvResult.error.message}` : "OK"));
console.log("DEBUG: process.env.OPENROUTER_KEY (present?):", process.env.OPENROUTER_KEY ? "[REDACTED]" : "MISSING");
// Basic validation / helpful warnings
if (!process.env.OPENROUTER_KEY) {
    logger_1.logger.warn("OPENROUTER_KEY is not set. LLM-related features that depend on OpenRouter will not work until this key is set.");
}
else {
    logger_1.logger.info("OPENROUTER_KEY found (redacted).");
}
if (!process.env.NODE_ENV) {
    logger_1.logger.info("NODE_ENV not set — defaulting to 'development' behavior.");
}
// Now import the Express/HTTP server after env has been loaded
const app_1 = __importDefault(require("./app"));
const envPort = process.env.PORT ?? process.env.SERVER_PORT ?? "4000";
const PORT = Number(envPort) || 4000;
app_1.default.listen(PORT, () => {
    logger_1.logger.info(`🚀 Server running on http://localhost:${PORT} (env: ${process.env.NODE_ENV ?? "undefined"})`);
    logger_1.logger.info("🔌 Socket.io server initialized (if configured).");
});
/**
 * Graceful shutdown helpers
 */
const gracefulShutdown = (reason, err) => {
    logger_1.logger.info(`Server shutting down: ${reason}`);
    if (err) {
        logger_1.logger.error("Shutdown triggered by error:", err);
    }
    // server is the imported HTTP server created in app.ts
    try {
        app_1.default.close((closeErr) => {
            if (closeErr) {
                logger_1.logger.error("Error while closing server:", closeErr);
                process.exit(1);
            }
            else {
                logger_1.logger.info("Server closed cleanly.");
                // if you have DB connections, close them here (example):
                // await prisma.$disconnect();
                process.exit(0);
            }
        });
        // Force exit if not closed within timeout
        setTimeout(() => {
            logger_1.logger.warn("Forcing shutdown after timeout.");
            process.exit(1);
        }, 10000).unref();
    }
    catch (closeCatchErr) {
        logger_1.logger.error("Failed during graceful shutdown:", closeCatchErr);
        process.exit(1);
    }
};
// Handle termination signals
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
// Uncaught exceptions & unhandled promise rejections
process.on("uncaughtException", (err) => {
    logger_1.logger.error("Uncaught Exception:", err);
    // attempt graceful shutdown but exit regardless
    try {
        gracefulShutdown("uncaughtException", err);
    }
    catch {
        process.exit(1);
    }
});
process.on("unhandledRejection", (reason) => {
    logger_1.logger.error("Unhandled Rejection (possibly a Promise rejection):", reason);
    // attempt graceful shutdown but exit regardless
    try {
        gracefulShutdown("unhandledRejection", reason instanceof Error ? reason : undefined);
    }
    catch {
        process.exit(1);
    }
});
