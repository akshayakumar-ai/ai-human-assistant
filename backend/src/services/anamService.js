import { env } from "../config/env.js";

const ANAM_BASE_URL = "https://api.anam.ai/v1";

function assertAnamKey() {
  if (!env.anamApiKey) {
    const err = new Error(
      "ANAM_API_KEY is not configured. Get 30 free min/month (no credit card) at https://lab.anam.ai and add it in API Keys."
    );
    err.statusCode = 503;
    err.code = "MISSING_ANAM_API_KEY";
    throw err;
  }
}

export async function listAnamAvatars() {
  assertAnamKey();

  const res = await fetch(`${ANAM_BASE_URL}/avatars?perPage=50`, {
    headers: {
      Authorization: `Bearer ${env.anamApiKey}`,
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(
      data?.message || data?.error || `Failed to load Anam avatars (${res.status})`
    );
    err.statusCode = res.status >= 400 ? res.status : 502;
    err.code = "ANAM_API_ERROR";
    throw err;
  }

  return (data?.data || []).map((a) => ({
    id: a.id,
    name: a.variantName ? `${a.displayName} (${a.variantName})` : a.displayName,
    preview_url: a.imageUrl || null,
    activeVersion: a.activeVersion || null,
  }));
}

export async function listAnamVoices() {
  assertAnamKey();

  const res = await fetch(`${ANAM_BASE_URL}/voices?perPage=50`, {
    headers: {
      Authorization: `Bearer ${env.anamApiKey}`,
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(
      data?.message || data?.error || `Failed to load Anam voices (${res.status})`
    );
    err.statusCode = res.status >= 400 ? res.status : 502;
    err.code = "ANAM_API_ERROR";
    throw err;
  }

  return data?.data || [];
}

/**
 * Mints a short-lived Anam session token using CUSTOMER_CLIENT_V1 so Groq
 * generates the AI responses and client.talk() drives realistic lip-sync speech.
 */
export async function createAnamSession({ avatarId, voiceId } = {}) {
  assertAnamKey();

  let chosenAvatarId =
    (typeof avatarId === "string" && avatarId.trim()) || env.anamAvatarId;
  let chosenVoiceId =
    (typeof voiceId === "string" && voiceId.trim()) || env.anamVoiceId;

  if (!chosenAvatarId) {
    const avatars = await listAnamAvatars();
    if (!avatars.length) {
      const err = new Error("No Anam stock avatars were returned for your account.");
      err.statusCode = 502;
      throw err;
    }
    chosenAvatarId = avatars[0].id;
  }

  if (!chosenVoiceId) {
    const voices = await listAnamVoices();
    const maleEnglish = voices.find(
      (v) =>
        String(v.gender || "").toLowerCase() === "male" &&
        String(v.language || "en").toLowerCase().startsWith("en")
    );
    const anyMale = voices.find(
      (v) => String(v.gender || "").toLowerCase() === "male"
    );
    chosenVoiceId = (maleEnglish || anyMale || voices[0])?.id || "";
  }

  if (!chosenVoiceId) {
    const err = new Error("No Anam voice was available for this account.");
    err.statusCode = 502;
    throw err;
  }

  const res = await fetch(`${ANAM_BASE_URL}/auth/session-token`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.anamApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      personaConfig: {
        name: "Alex",
        avatarId: chosenAvatarId,
        voiceId: chosenVoiceId,
        llmId: "CUSTOMER_CLIENT_V1",
        maxSessionLengthSeconds: 180,
      },
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.sessionToken) {
    const rawMsg =
      data?.message || data?.error || `Anam session request failed (${res.status})`;
    const err = new Error(rawMsg);
    err.statusCode = res.status >= 400 ? res.status : 502;
    err.code = res.status === 401 ? "INVALID_ANAM_KEY" : "ANAM_SESSION_ERROR";
    throw err;
  }

  return {
    provider: "anam",
    sessionToken: data.sessionToken,
    avatarId: chosenAvatarId,
    voiceId: chosenVoiceId,
  };
}
