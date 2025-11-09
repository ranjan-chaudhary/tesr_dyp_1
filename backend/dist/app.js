"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const path_1 = __importDefault(require("path"));
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const http_1 = require("http");
require("express-async-errors");
const routes_1 = __importDefault(require("./routes"));
const error_middleware_1 = require("./middlewares/error.middleware");
const logger_1 = require("./utils/logger");
const socket_service_1 = __importDefault(require("./services/socket.service"));
const app = (0, express_1.default)();
/* -------------------------------------------------------------------------- */
/*                              GLOBAL MIDDLEWARES                            */
/* -------------------------------------------------------------------------- */
// Serve uploaded files statically
app.use("/uploads", express_1.default.static(path_1.default.join(__dirname, "../uploads")));
// Security headers
app.use((0, helmet_1.default)());
// Body parsers
app.use(express_1.default.json({ limit: "10mb" })); // increased to 10mb just in case large notes
app.use(express_1.default.urlencoded({ extended: true }));
// Cookie parser for authentication
app.use((0, cookie_parser_1.default)());
// CORS (frontend origin)
const origin = process.env.CORS_ORIGIN ?? "http://localhost:5173";
app.use((0, cors_1.default)({
    origin,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
}));
/* -------------------------------------------------------------------------- */
/*                              REQUEST LOGGER                                */
/* -------------------------------------------------------------------------- */
app.use((req, res, next) => {
    logger_1.logger.info({
        method: req.method,
        path: req.originalUrl,
    });
    // Debugging request body
    if (req.method !== "GET") {
        console.log("🟢 [Incoming Request Body] =>", JSON.stringify(req.body, null, 2));
    }
    next();
});
/* -------------------------------------------------------------------------- */
/*                                   ROUTES                                   */
/* -------------------------------------------------------------------------- */
app.use("/api", routes_1.default);
/* -------------------------------------------------------------------------- */
/*                             404 FALLBACK ROUTE                             */
/* -------------------------------------------------------------------------- */
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.originalUrl}`,
    });
});
/* -------------------------------------------------------------------------- */
/*                             GLOBAL ERROR HANDLER                           */
/* -------------------------------------------------------------------------- */
app.use(error_middleware_1.errorHandler);
/* -------------------------------------------------------------------------- */
/*                              SOCKET.IO SERVER                              */
/* -------------------------------------------------------------------------- */
const server = (0, http_1.createServer)(app);
const socketService = new socket_service_1.default(server);
global.socketService = socketService;
/* -------------------------------------------------------------------------- */
/*                                   EXPORT                                   */
/* -------------------------------------------------------------------------- */
exports.default = server;
