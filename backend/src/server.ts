// backend/src/server.ts
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { logger } from "./utils/logger";

/**
 * Load .env explicitly from project root (backend/.env) but be defensive:
 * - If explicit file doesn't exist, fall back to process.cwd()/.env
 * - Always log a redacted presence check for sensitive keys
 */

// Try explicit backend .env first
const explicitEnvPath = path.resolve(__dirname, "..", ".env");
let dotenvResult: dotenv.DotenvConfigOutput | undefined;

if (fs.existsSync(explicitEnvPath)) {
  dotenvResult = dotenv.config({ path: explicitEnvPath });
  logger.info(`Loaded environment from explicit path: ${explicitEnvPath}`);
} else {
  // fallback: look for .env at process.cwd()
  const fallbackEnvPath = path.resolve(process.cwd(), ".env");
  if (fs.existsSync(fallbackEnvPath)) {
    dotenvResult = dotenv.config({ path: fallbackEnvPath });
    logger.info(`Explicit path missing; loaded environment from fallback path: ${fallbackEnvPath}`);
  } else {
    // Try default dotenv behavior (no path)
    dotenvResult = dotenv.config();
    logger.warn("No explicit .env file found at backend/.env or project root .env — continuing with existing environment variables.");
  }
}

// Diagnostics (redacted sensitive values)
console.log("DEBUG: process.cwd():", process.cwd());
console.log("DEBUG: __dirname (server.ts):", __dirname);
console.log("DEBUG: explicitEnvPath:", explicitEnvPath);
console.log("DEBUG: explicit .env exists:", fs.existsSync(explicitEnvPath));
console.log("DEBUG: dotenv.config() result:", dotenvResult && (dotenvResult.error ? `ERROR: ${dotenvResult.error.message}` : "OK"));
console.log(
  "DEBUG: process.env.OPENROUTER_KEY (present?):",
  process.env.OPENROUTER_KEY ? "[REDACTED]" : "MISSING"
);

// Basic validation / helpful warnings
if (!process.env.OPENROUTER_KEY) {
  logger.warn("OPENROUTER_KEY is not set. LLM-related features that depend on OpenRouter will not work until this key is set.");
} else {
  logger.info("OPENROUTER_KEY found (redacted).");
}

if (!process.env.NODE_ENV) {
  logger.info("NODE_ENV not set — defaulting to 'development' behavior.");
}

// Now import the Express/HTTP server after env has been loaded
import server from "./app";

const envPort = process.env.PORT ?? process.env.SERVER_PORT ?? "4000";
const PORT = Number(envPort) || 4000;

server.listen(PORT, () => {
  logger.info(`🚀 Server running on http://localhost:${PORT} (env: ${process.env.NODE_ENV ?? "undefined"})`);
  logger.info("🔌 Socket.io server initialized (if configured).");
});

/**
 * Graceful shutdown helpers
 */
const gracefulShutdown = (reason: string, err?: Error) => {
  logger.info(`Server shutting down: ${reason}`);
  if (err) {
    logger.error("Shutdown triggered by error:", err);
  }

  // server is the imported HTTP server created in app.ts
  try {
    server.close((closeErr) => {
      if (closeErr) {
        logger.error("Error while closing server:", closeErr);
        process.exit(1);
      } else {
        logger.info("Server closed cleanly.");
        // if you have DB connections, close them here (example):
        // await prisma.$disconnect();
        process.exit(0);
      }
    });

    // Force exit if not closed within timeout
    setTimeout(() => {
      logger.warn("Forcing shutdown after timeout.");
      process.exit(1);
    }, 10_000).unref();
  } catch (closeCatchErr) {
    logger.error("Failed during graceful shutdown:", closeCatchErr);
    process.exit(1);
  }
};

// Handle termination signals
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

// Uncaught exceptions & unhandled promise rejections
process.on("uncaughtException", (err) => {
  logger.error("Uncaught Exception:", err);
  // attempt graceful shutdown but exit regardless
  try {
    gracefulShutdown("uncaughtException", err);
  } catch {
    process.exit(1);
  }
});

process.on("unhandledRejection", (reason: any) => {
  logger.error("Unhandled Rejection (possibly a Promise rejection):", reason);
  // attempt graceful shutdown but exit regardless
  try {
    gracefulShutdown("unhandledRejection", reason instanceof Error ? reason : undefined);
  } catch {
    process.exit(1);
  }
});
