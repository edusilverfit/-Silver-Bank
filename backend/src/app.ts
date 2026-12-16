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

const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  "https://frontend-eduardo-akere.vercel.app",
  "https://frontend-alpha-henna-bbpds6rrf9.vercel.app",
  "https://frontend-git-main-eduardo-akere.vercel.app",
];

app.use(
  cors({
    origin: allowedOrigins,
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

export default app;
