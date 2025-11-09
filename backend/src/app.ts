import path from "path";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { createServer } from "http";
import "express-async-errors";

import routes from "./routes";
import { errorHandler } from "./middlewares/error.middleware";
import { logger } from "./utils/logger";
import SocketService from "./services/socket.service";

const app = express();

/* -------------------------------------------------------------------------- */
/*                              GLOBAL MIDDLEWARES                            */
/* -------------------------------------------------------------------------- */

// Serve uploaded files statically
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// Security headers
app.use(helmet());

// Body parsers
app.use(express.json({ limit: "10mb" })); // increased to 10mb just in case large notes
app.use(express.urlencoded({ extended: true }));

// Cookie parser for authentication
app.use(cookieParser());

// CORS (frontend origin)
const origin = process.env.CORS_ORIGIN ?? "http://localhost:5173";
app.use(
  cors({
    origin,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

/* -------------------------------------------------------------------------- */
/*                              REQUEST LOGGER                                */
/* -------------------------------------------------------------------------- */

app.use((req, res, next) => {
  logger.info({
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

app.use("/api", routes);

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

app.use(errorHandler);

/* -------------------------------------------------------------------------- */
/*                              SOCKET.IO SERVER                              */
/* -------------------------------------------------------------------------- */

const server = createServer(app);

const socketService = new SocketService(server);

// Make socket service globally available
declare global {
  // eslint-disable-next-line no-var
  var socketService: SocketService;
}
global.socketService = socketService;

/* -------------------------------------------------------------------------- */
/*                                   EXPORT                                   */
/* -------------------------------------------------------------------------- */

export default server;
