import { Router } from "express";
import { env } from "../config/env.js";
import { createAnamSession, listAnamAvatars } from "../services/anamService.js";
import {
  createLiveAvatarSession,
  listPublicAvatars,
  stopActiveLiveAvatarSessions,
} from "../services/heygenService.js";

const router = Router();

router.post("/session", async (req, res, next) => {
  try {
    const { provider, avatarId, voiceId } = req.body || {};
    const activeProvider =
      provider === "anam" || provider === "liveavatar"
        ? provider
        : env.avatarProvider;

    if (activeProvider === "anam") {
      const session = await createAnamSession({ avatarId, voiceId });
      return res.json(session);
    }

    const session = await createLiveAvatarSession({ avatarId });
    return res.json({ provider: "liveavatar", ...session });
  } catch (error) {
    return next(error);
  }
});

router.post("/stop", async (_req, res) => {
  if (env.avatarProvider === "liveavatar") {
    await stopActiveLiveAvatarSessions();
  }
  return res.json({ stopped: true });
});

router.get("/public", async (req, res, next) => {
  try {
    const requested = req.query.provider;
    const activeProvider =
      requested === "anam" || requested === "liveavatar"
        ? requested
        : env.avatarProvider;

    if (activeProvider === "anam") {
      const results = await listAnamAvatars();
      return res.json({
        provider: "anam",
        avatars: { results },
      });
    }

    const avatars = await listPublicAvatars();
    return res.json({
      provider: "liveavatar",
      avatars,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
