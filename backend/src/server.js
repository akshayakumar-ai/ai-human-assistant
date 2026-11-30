import express from "express";
import cors from "cors";
import { DEFAULT_LIVEAVATAR_ID, env } from "./config/env.js";
import chatRoutes from "./routes/chatRoutes.js";
import avatarRoutes from "./routes/avatarRoutes.js";
import configRoutes from "./routes/configRoutes.js";

const app = express();

const allowedOrigins = env.corsOrigin
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  const avatarConfigured =
    env.avatarProvider === "anam"
      ? Boolean(env.anamApiKey)
      : Boolean(env.heygenApiKey);

  res.json({
    status: "ok",
    provider: env.aiProvider,
    model: env.groqModel,
    avatarProvider: env.avatarProvider,
    avatarConfigured,
    aiConfigured: Boolean(env.groqApiKey),
    anamConfigured: Boolean(env.anamApiKey),
    anamAvatarId: env.anamAvatarId,
    heygenConfigured: Boolean(env.heygenApiKey),
    avatarId: env.heygenAvatarId || DEFAULT_LIVEAVATAR_ID,
    sandbox: env.heygenSandbox,
  });
});

app.use("/api/chat", chatRoutes);
app.use("/api/avatar", avatarRoutes);
app.use("/api/config", configRoutes);

app.use((err, _req, res, _next) => {
  const status = err.statusCode || err.status || 500;
  res.status(status).json({
    error: err.message || "Internal server error",
    code: err.code || "SERVER_ERROR",
  });
});

app.listen(env.port, () => {
  console.log(`AI Human Assistant backend listening on http://localhost:${env.port}`);
  console.log(
    `Avatar provider: ${env.avatarProvider.toUpperCase()} | Groq key: ${env.groqApiKey ? "YES" : "NO"} | Anam key: ${env.anamApiKey ? "YES" : "NO"} | LiveAvatar key: ${env.heygenApiKey ? "YES" : "NO"}`
  );
});
