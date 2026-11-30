import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envFilePath = path.resolve(__dirname, "../../.env");

dotenv.config({ path: envFilePath });

export const DEFAULT_LIVEAVATAR_ID = "dd73ea75-1218-4ef3-92ce-606d5f7fbc0a";
export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";

const rawGroqModel = (process.env.GROQ_MODEL || "").trim();
const resolvedGroqModel =
  !rawGroqModel || rawGroqModel === "llama-3.3-70b-versatile"
    ? DEFAULT_GROQ_MODEL
    : rawGroqModel;

function resolveInitialAvatarProvider() {
  const configured = (process.env.AVATAR_PROVIDER || "").trim().toLowerCase();
  if (configured === "anam" || configured === "liveavatar") {
    return configured;
  }
  if ((process.env.ANAM_API_KEY || "").trim()) {
    return "anam";
  }
  if ((process.env.HEYGEN_API_KEY || "").trim()) {
    return "liveavatar";
  }
  return "anam";
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
  aiProvider: process.env.AI_PROVIDER || "groq",
  groqApiKey: (process.env.GROQ_API_KEY || "").trim(),
  groqModel: resolvedGroqModel,
  avatarProvider: resolveInitialAvatarProvider(),
  anamApiKey: (process.env.ANAM_API_KEY || "").trim(),
  anamAvatarId: (process.env.ANAM_AVATAR_ID || "").trim(),
  anamVoiceId: (process.env.ANAM_VOICE_ID || "").trim(),
  heygenApiKey: (process.env.HEYGEN_API_KEY || "").trim(),
  heygenAvatarId: (process.env.HEYGEN_AVATAR_ID || "").trim(),
  heygenVoiceId: (process.env.HEYGEN_VOICE_ID || "").trim(),
  heygenContextId: (process.env.HEYGEN_CONTEXT_ID || "").trim(),
  heygenSandbox: process.env.HEYGEN_SANDBOX !== "false",
};

function sanitizeKey(value) {
  if (typeof value !== "string") return "";
  return value.trim().replace(/^["']|["']$/g, "");
}

/**
 * Updates API credentials in memory and persists them to backend/.env
 * so keys are never stored or exposed in frontend source code.
 */
export function updateEnvKeys({
  avatarProvider,
  groqApiKey,
  anamApiKey,
  anamAvatarId,
  anamVoiceId,
  heygenApiKey,
  heygenAvatarId,
  heygenSandbox,
}) {
  if (avatarProvider === "anam" || avatarProvider === "liveavatar") {
    env.avatarProvider = avatarProvider;
  }

  const cleanGroq = sanitizeKey(groqApiKey);
  const cleanAnam = sanitizeKey(anamApiKey);
  const cleanAnamAvatar = sanitizeKey(anamAvatarId);
  const cleanAnamVoice = sanitizeKey(anamVoiceId);
  const cleanHeygen = sanitizeKey(heygenApiKey);
  const cleanHeygenAvatar = sanitizeKey(heygenAvatarId);

  if (cleanGroq) env.groqApiKey = cleanGroq;
  if (cleanAnam) env.anamApiKey = cleanAnam;
  if (typeof anamAvatarId === "string") env.anamAvatarId = cleanAnamAvatar;
  if (typeof anamVoiceId === "string") env.anamVoiceId = cleanAnamVoice;
  if (cleanHeygen) env.heygenApiKey = cleanHeygen;
  if (cleanHeygenAvatar) env.heygenAvatarId = cleanHeygenAvatar;
  if (typeof heygenSandbox === "boolean") env.heygenSandbox = heygenSandbox;

  const lines = [
    `PORT=${env.port}`,
    `CORS_ORIGIN=${env.corsOrigin}`,
    `AI_PROVIDER=${env.aiProvider}`,
    `GROQ_MODEL=${env.groqModel}`,
    `GROQ_API_KEY=${env.groqApiKey}`,
    `AVATAR_PROVIDER=${env.avatarProvider}`,
    `ANAM_API_KEY=${env.anamApiKey}`,
    `ANAM_AVATAR_ID=${env.anamAvatarId}`,
    `ANAM_VOICE_ID=${env.anamVoiceId}`,
    `HEYGEN_API_KEY=${env.heygenApiKey}`,
    `HEYGEN_AVATAR_ID=${env.heygenAvatarId}`,
    `HEYGEN_VOICE_ID=${env.heygenVoiceId}`,
    `HEYGEN_CONTEXT_ID=${env.heygenContextId}`,
    `HEYGEN_SANDBOX=${env.heygenSandbox ? "true" : "false"}`,
  ];

  try {
    fs.writeFileSync(envFilePath, `${lines.join("\n")}\n`, "utf8");
  } catch (err) {
    console.warn("Could not write .env file (read-only filesystem):", err.message);
  }
}

export const ASSISTANT_SYSTEM_PROMPT = `You are Alex, a friendly, calm, intelligent, and helpful human-like AI assistant in a live video call.
Guidelines for your responses:
- Speak naturally and conversationally, like a real person talking face-to-face—never robotic.
- Keep answers clear, concise, and natural when spoken aloud (usually 2 to 4 sentences unless the user asks for deep detail).
- Explain difficult concepts in simple, everyday language.
- Remember context from earlier in this session and handle follow-up questions naturally.
- Respond warmly to greetings, ask a brief clarifying question when needed, and avoid repeating the same phrasing.`;
