import { DEFAULT_LIVEAVATAR_ID, env } from "../config/env.js";

const LIVEAVATAR_TOKEN_URL = "https://api.liveavatar.com/v1/sessions/token";
const LIVEAVATAR_STOP_URL = "https://api.liveavatar.com/v1/sessions/stop";
const LIVEAVATAR_SESSIONS_URL = "https://api.liveavatar.com/v1/sessions?type=active";
const LIVEAVATAR_AVATARS_URL =
  "https://api.liveavatar.com/v1/avatars/public?page_size=100";

let lastSession = null;

/**
 * Best-effort cleanup of any active LiveAvatar session (especially important in
 * Sandbox Mode where only 1 concurrent session is allowed).
 */
export async function stopActiveLiveAvatarSessions() {
  if (lastSession?.sessionToken) {
    try {
      await fetch(LIVEAVATAR_STOP_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${lastSession.sessionToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ session_id: lastSession.sessionId }),
      });
    } catch {
      // Ignore errors if session already expired
    }
    lastSession = null;
  }

  if (!env.heygenApiKey) return;

  try {
    const listRes = await fetch(LIVEAVATAR_SESSIONS_URL, {
      headers: { "X-API-KEY": env.heygenApiKey },
    });
    if (!listRes.ok) return;
    const listData = await listRes.json().catch(() => ({}));
    const activeSessions = listData?.data?.results || [];

    for (const s of activeSessions) {
      const sid = s?.session_id || s?.id;
      if (!sid) continue;
      await fetch(LIVEAVATAR_STOP_URL, {
        method: "POST",
        headers: {
          "X-API-KEY": env.heygenApiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ session_id: sid }),
      }).catch(() => {});
    }
  } catch {
    // Best-effort cleanup only
  }
}

/**
 * Creates a LiveAvatar WebRTC session token using HEYGEN_API_KEY on the server.
 */
export async function createLiveAvatarSession({ avatarId } = {}) {
  if (!env.heygenApiKey) {
    const err = new Error(
      "HEYGEN_API_KEY is not configured. Add your LiveAvatar API key in Configure Keys or backend/.env."
    );
    err.statusCode = 503;
    err.code = "MISSING_HEYGEN_API_KEY";
    throw err;
  }

  // Stop any leftover session before minting a new one to avoid 1-session sandbox limits
  await stopActiveLiveAvatarSessions();

  const chosenAvatarId =
    (typeof avatarId === "string" && avatarId.trim()) ||
    env.heygenAvatarId ||
    DEFAULT_LIVEAVATAR_ID;

  const payload = {
    mode: "FULL",
    avatar_id: chosenAvatarId,
    is_sandbox: env.heygenSandbox,
    video_settings: {
      quality: "high",
      encoding: "H264",
    },
    avatar_persona: {
      ...(env.heygenVoiceId ? { voice_id: env.heygenVoiceId } : {}),
      ...(env.heygenContextId ? { context_id: env.heygenContextId } : {}),
      language: "en",
    },
  };

  const response = await fetch(LIVEAVATAR_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-KEY": env.heygenApiKey,
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || !data?.data?.session_token) {
    const rawMsg =
      data?.message ||
      data?.error ||
      `LiveAvatar session request failed (${response.status})`;
    const isInvalidKey =
      response.status === 401 ||
      rawMsg.toLowerCase().includes("invalid api key");

    let friendlyMsg = rawMsg;
    if (isInvalidKey) {
      let isClassicHeyGenKey = false;
      try {
        const classicCheck = await fetch(
          "https://api.heygen.com/v2/user/remaining_quota",
          { headers: { "X-Api-Key": env.heygenApiKey } }
        );
        isClassicHeyGenKey = classicCheck.ok;
      } catch {
        // Ignore network errors during hint check
      }

      friendlyMsg = isClassicHeyGenKey
        ? "You entered a classic HeyGen Studio API key (app.heygen.com), which only supports pre-recorded video generation. Real-time streaming avatars moved to LiveAvatar — sign in at https://app.liveavatar.com/developers and paste your LiveAvatar API key."
        : "Invalid LiveAvatar API key. Generate a LiveAvatar key at https://app.liveavatar.com/developers (standard app.heygen.com keys will not work).";
    }

    const err = new Error(friendlyMsg);
    err.statusCode = response.status >= 400 ? response.status : 502;
    err.code = "LIVEAVATAR_SESSION_ERROR";
    throw err;
  }

  lastSession = {
    sessionToken: data.data.session_token,
    sessionId: data.data.session_id,
  };

  return {
    sessionToken: data.data.session_token,
    sessionId: data.data.session_id,
    avatarId: chosenAvatarId,
    sandbox: env.heygenSandbox,
  };
}

export async function listPublicAvatars() {
  if (!env.heygenApiKey) {
    const err = new Error("HEYGEN_API_KEY is not configured.");
    err.statusCode = 503;
    err.code = "MISSING_HEYGEN_API_KEY";
    throw err;
  }

  const response = await fetch(LIVEAVATAR_AVATARS_URL, {
    headers: {
      "X-API-KEY": env.heygenApiKey,
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(
      data?.message || `Failed to load LiveAvatar list (${response.status})`
    );
    err.statusCode = response.status >= 400 ? response.status : 502;
    throw err;
  }

  return data?.data || data;
}
