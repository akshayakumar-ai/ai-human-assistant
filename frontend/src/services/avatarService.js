import {
  AgentEventsEnum,
  LiveAvatarSession,
  SessionDisconnectReason,
  SessionEvent,
  SessionState,
} from "@heygen/liveavatar-web-sdk";
import { AnamEvent, createClient as createAnamClient } from "@anam-ai/js-sdk";
import { API_CONFIG } from "../config/apiConfig";

export const AVATAR_STATUS = {
  CONNECTING: "connecting",
  CONNECTED: "connected",
  RECONNECTING: "reconnecting",
  DISCONNECTED: "disconnected",
  ERROR: "error",
};

export async function stopServerAvatarSession() {
  try {
    await fetch(`${API_CONFIG.baseUrl}/api/avatar/stop`, {
      method: "POST",
      keepalive: true,
    });
  } catch {
    // Best-effort cleanup
  }
}

export function beaconStopAvatarSession() {
  if (typeof navigator !== "undefined" && navigator.sendBeacon) {
    navigator.sendBeacon(`${API_CONFIG.baseUrl}/api/avatar/stop`);
  }
}

export async function requestAvatarSessionToken(options = {}) {
  const res = await fetch(
    `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.avatarSession}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(options),
    }
  );

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.sessionToken) {
    const err = new Error(
      data.error || `Could not start avatar session (${res.status})`
    );
    err.code = data.code || "AVATAR_SESSION_ERROR";
    err.status = res.status;
    throw err;
  }

  return data;
}

/**
 * Unified WebRTC Avatar Adapter supporting both Anam AI and HeyGen LiveAvatar.
 */
export function createAvatarClient({
  provider,
  sessionToken,
  videoElementId,
  videoElement,
  onStreamReady,
  onStateChange,
  onDisconnected,
  onAvatarSpeakStart,
  onAvatarSpeakEnd,
}) {
  if (provider === "anam") {
    const client = createAnamClient(sessionToken, {
      disableInputAudio: true,
    });

    let speechEndTimer = null;

    client.addListener(AnamEvent.CONNECTION_ESTABLISHED, () => {
      onStateChange?.(AVATAR_STATUS.CONNECTED);
    });

    client.addListener(AnamEvent.VIDEO_PLAY_STARTED, () => {
      onStreamReady?.();
      onStateChange?.(AVATAR_STATUS.CONNECTED);
    });

    client.addListener(AnamEvent.CONNECTION_CLOSED, (reason, details) => {
      if (speechEndTimer) clearTimeout(speechEndTimer);
      const isClient = reason === "normal";
      const isStartFailed = !client.isStreaming();
      onDisconnected?.(details || reason || "CLOSED", isClient, isStartFailed);
    });

    client.addListener(AnamEvent.TALK_STREAM_INTERRUPTED, () => {
      if (speechEndTimer) clearTimeout(speechEndTimer);
      onAvatarSpeakEnd?.();
    });

    client.addListener(AnamEvent.MESSAGE_STREAM_EVENT_RECEIVED, (msgEvent) => {
      if (msgEvent?.role === "persona") {
        onAvatarSpeakStart?.();
        if (msgEvent?.endOfSpeech) {
          if (speechEndTimer) clearTimeout(speechEndTimer);
          speechEndTimer = setTimeout(() => {
            onAvatarSpeakEnd?.();
          }, 450);
        }
      }
    });

    return {
      provider: "anam",
      async start() {
        await client.streamToVideoElement(videoElementId);
      },
      async speak(text) {
        onAvatarSpeakStart?.();
        try {
          await client.talk(text);
        } finally {
          // Fallback clear if endOfSpeech event doesn't arrive
          if (speechEndTimer) clearTimeout(speechEndTimer);
          const estMs = Math.min(12000, Math.max(1500, text.length * 60));
          speechEndTimer = setTimeout(() => {
            onAvatarSpeakEnd?.();
          }, estMs);
        }
      },
      interrupt() {
        if (speechEndTimer) clearTimeout(speechEndTimer);
        if (client.isStreaming()) {
          client.interruptPersona();
        }
        onAvatarSpeakEnd?.();
      },
      startListening() {},
      stopListening() {},
      async keepAlive() {},
      async stop() {
        if (speechEndTimer) clearTimeout(speechEndTimer);
        await client.stopStreaming();
      },
    };
  }

  // Default: HeyGen LiveAvatar Web SDK
  const session = new LiveAvatarSession(sessionToken, {
    voiceChat: false,
  });

  session.on(SessionEvent.SESSION_STREAM_READY, () => {
    if (videoElement) {
      session.attach(videoElement);
      videoElement.muted = false;
      videoElement.play().catch(() => {
        videoElement.muted = true;
        videoElement.play().catch(() => {});
      });
    }
    onStreamReady?.();
  });

  session.on(SessionEvent.SESSION_STATE_CHANGED, (state) => {
    if (state === SessionState.CONNECTED) {
      onStateChange?.(AVATAR_STATUS.CONNECTED);
    } else if (state === SessionState.CONNECTING) {
      onStateChange?.(AVATAR_STATUS.CONNECTING);
    } else if (state === SessionState.DISCONNECTED) {
      onStateChange?.(AVATAR_STATUS.DISCONNECTED);
    }
  });

  session.on(SessionEvent.SESSION_DISCONNECTED, (reason) => {
    const isClient = reason === SessionDisconnectReason.CLIENT_INITIATED;
    const isStartFailed = reason === SessionDisconnectReason.SESSION_START_FAILED;
    onDisconnected?.(reason, isClient, isStartFailed);
  });

  session.on(AgentEventsEnum.AVATAR_SPEAK_STARTED, () => {
    onAvatarSpeakStart?.();
  });

  session.on(AgentEventsEnum.AVATAR_SPEAK_ENDED, () => {
    onAvatarSpeakEnd?.();
  });

  return {
    provider: "liveavatar",
    async start() {
      await session.start();
    },
    speak(text) {
      session.repeat(text);
    },
    interrupt() {
      session.interrupt();
    },
    startListening() {
      session.startListening();
    },
    stopListening() {
      session.stopListening();
    },
    async keepAlive() {
      await session.keepAlive();
    },
    async stop() {
      await session.stop();
    },
  };
}
