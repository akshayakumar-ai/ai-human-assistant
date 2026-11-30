import { Router } from "express";
import { DEFAULT_LIVEAVATAR_ID, env, updateEnvKeys } from "../config/env.js";

const router = Router();

function buildStatusPayload() {
  const avatarConfigured =
    env.avatarProvider === "anam"
      ? Boolean(env.anamApiKey)
      : Boolean(env.heygenApiKey);

  return {
    avatarProvider: env.avatarProvider,
    aiConfigured: Boolean(env.groqApiKey),
    avatarConfigured,
    anamConfigured: Boolean(env.anamApiKey),
    anamAvatarId: env.anamAvatarId,
    heygenConfigured: Boolean(env.heygenApiKey),
    avatarId: env.heygenAvatarId || DEFAULT_LIVEAVATAR_ID,
    sandbox: env.heygenSandbox,
  };
}

router.get("/status", (_req, res) => {
  res.json(buildStatusPayload());
});

router.post("/keys", async (req, res) => {
  const {
    avatarProvider,
    groqApiKey,
    anamApiKey,
    anamAvatarId,
    anamVoiceId,
    heygenApiKey,
    heygenAvatarId,
    heygenSandbox,
  } = req.body || {};

  const cleanAnam =
    typeof anamApiKey === "string"
      ? anamApiKey.trim().replace(/^["']|["']$/g, "")
      : "";

  const cleanHeygen =
    typeof heygenApiKey === "string"
      ? heygenApiKey.trim().replace(/^["']|["']$/g, "")
      : "";

  const hasAnyUpdate =
    avatarProvider === "anam" ||
    avatarProvider === "liveavatar" ||
    (typeof groqApiKey === "string" && groqApiKey.trim()) ||
    Boolean(cleanAnam) ||
    typeof anamAvatarId === "string" ||
    typeof anamVoiceId === "string" ||
    Boolean(cleanHeygen) ||
    (typeof heygenAvatarId === "string" && heygenAvatarId.trim()) ||
    typeof heygenSandbox === "boolean";

  if (!hasAnyUpdate) {
    return res.status(400).json({
      error: "Please provide at least one API key or setting to save.",
    });
  }

  // Validate newly entered Anam API key before overwriting
  if (cleanAnam) {
    try {
      const verifyAnam = await fetch("https://api.anam.ai/v1/avatars", {
        headers: { Authorization: `Bearer ${cleanAnam}` },
      });
      if (verifyAnam.status === 401 || verifyAnam.status === 403) {
        return res.status(400).json({
          error:
            "That Anam API key was rejected (401/403). Please copy your API key from https://lab.anam.ai.",
        });
      }
    } catch {
      // Allow save on transient network failures
    }
  }

  // Validate newly entered LiveAvatar key before overwriting
  if (cleanHeygen) {
    try {
      const verifyHeygen = await fetch("https://api.liveavatar.com/v1/avatars", {
        headers: { "X-API-KEY": cleanHeygen },
      });
      if (verifyHeygen.status === 401) {
        return res.status(400).json({
          error:
            "That LiveAvatar API key is invalid (did you accidentally paste an Avatar ID into the API Key box?). Please paste the key from app.liveavatar.com/developers.",
        });
      }
    } catch {
      // Allow save on transient network failures
    }
  }

  updateEnvKeys({
    avatarProvider,
    groqApiKey,
    anamApiKey: cleanAnam,
    anamAvatarId,
    anamVoiceId,
    heygenApiKey: cleanHeygen,
    heygenAvatarId,
    heygenSandbox,
  });

  // Never return raw API keys back to the frontend
  return res.json({
    saved: true,
    ...buildStatusPayload(),
  });
});

export default router;
