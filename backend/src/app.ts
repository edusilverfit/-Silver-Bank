import "dotenv/config";

import cors from "cors";
import express from "express";

import accountRoutes from "./routes/accountRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import databaseRoutes from "./routes/databaseRoutes.js";
import healthRoutes from "./routes/healthRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import securityActivityRoutes from "./routes/securityActivityRoutes.js";
import virtualCardRoutes from "./routes/virtualCardRoutes.js";
import authRateLimit from "./middlewares/authRateLimit.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { requestLogger } from "./middlewares/requestLogger.js";
import { getAllowedOrigins, isAllowedOrigin } from "./config/cors.js";
import { securityHeaders } from "./middlewares/securityHeaders.js";

const app = express();

// Railway terminates the public connection at its proxy and forwards the
// original client address in X-Forwarded-For. Trust the single proxy hop
// so rate limiters use the real client IP instead of rejecting the header.
app.set("trust proxy", 1);

const allowedOrigins = getAllowedOrigins();

app.use(securityHeaders);
app.use(requestLogger);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || isAllowedOrigin(origin, allowedOrigins)) {
        callback(null, true);
        return;
      }

      callback(null, false);
    },
    credentials: true,
  }),
);

app.use(express.json());

app.use("/api/health", healthRoutes);
app.use("/api/database", databaseRoutes);
app.use("/api/auth", authRateLimit, authRoutes);
app.use("/api/accounts", accountRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/security-activities", securityActivityRoutes);
app.use("/api/virtual-card", virtualCardRoutes);

app.use(errorHandler);

export default app;
