import { Router } from "express";
import {
  clearSessionMemory,
  generateAssistantReply,
} from "../services/aiService.js";

const router = Router();

router.post("/", async (req, res, next) => {
  try {
    const { message, sessionId } = req.body || {};

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "Please provide a non-empty 'message' string.",
      });
    }

    const result = await generateAssistantReply({
      sessionId: typeof sessionId === "string" ? sessionId : "default",
      message,
    });

    return res.json(result);
  } catch (error) {
    return next(error);
  }
});

router.post("/clear", (req, res) => {
  const { sessionId } = req.body || {};
  clearSessionMemory(typeof sessionId === "string" ? sessionId : "default");
  return res.json({ cleared: true });
});

export default router;
