import Groq from "groq-sdk";
import { ASSISTANT_SYSTEM_PROMPT, env } from "../config/env.js";

const MAX_HISTORY_MESSAGES = 20;
const sessionHistories = new Map();

function getClient() {
  if (!env.groqApiKey) {
    const error = new Error(
      "GROQ_API_KEY is missing. Add it to backend/.env (get a free key at https://console.groq.com)."
    );
    error.statusCode = 503;
    error.code = "MISSING_API_KEY";
    throw error;
  }
  return new Groq({ apiKey: env.groqApiKey });
}

export function clearSessionMemory(sessionId) {
  if (sessionId) {
    sessionHistories.delete(sessionId);
  }
}

export async function generateAssistantReply({ sessionId, message }) {
  const groq = getClient();
  const key = sessionId || "default";

  const history = sessionHistories.get(key) || [];
  const nextHistory = [
    ...history,
    { role: "user", content: message.trim() },
  ].slice(-MAX_HISTORY_MESSAGES);

  const candidateModels = Array.from(
    new Set([env.groqModel, "openai/gpt-oss-120b", "openai/gpt-oss-20b"])
  );

  let completion = null;
  let usedModel = env.groqModel;
  let lastError = null;

  for (const model of candidateModels) {
    try {
      completion = await groq.chat.completions.create({
        model,
        messages: [
          { role: "system", content: ASSISTANT_SYSTEM_PROMPT },
          ...nextHistory,
        ],
        temperature: 0.7,
        max_tokens: 450,
      });
      usedModel = model;
      break;
    } catch (err) {
      lastError = err;
      const msg = String(err?.message || "");
      if (err?.status === 404 || msg.includes("model_not_found")) {
        continue;
      }
      throw err;
    }
  }

  if (!completion) {
    throw lastError || new Error("No available Groq chat model succeeded.");
  }

  const reply = completion.choices[0]?.message?.content?.trim();
  if (!reply) {
    const err = new Error("Groq returned an empty response.");
    err.statusCode = 502;
    throw err;
  }

  const updatedHistory = [
    ...nextHistory,
    { role: "assistant", content: reply },
  ].slice(-MAX_HISTORY_MESSAGES);
  sessionHistories.set(key, updatedHistory);

  return {
    reply,
    model: usedModel,
    sessionId: key,
  };
}
