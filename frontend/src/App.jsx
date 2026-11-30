import { useCallback, useEffect, useRef, useState } from "react";
import { AvatarPanel } from "./components/AvatarPanel";
import { ChatPanel } from "./components/ChatPanel";
import { ApiKeysModal } from "./components/ApiKeysModal";
import {
  AVATAR_STATUS,
  beaconStopAvatarSession,
  createAvatarClient,
  requestAvatarSessionToken,
  stopServerAvatarSession,
} from "./services/avatarService";
import {
  checkBackendHealth,
  clearChatSession,
  saveApiKeys,
  sendChatMessage,
} from "./services/aiService";
import {
  startSpeechRecognition,
  stopSpeechRecognition,
} from "./services/voiceService";

function formatTime() {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function createSessionId() {
  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const videoRef = useRef(null);
  const avatarSessionRef = useRef(null);
  const keepAliveRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const manualDisconnectRef = useRef(false);
  const isConnectingRef = useRef(false);
  const reconnectAttemptsRef = useRef(0);
  const sessionIdRef = useRef(createSessionId());
  const requestSeqRef = useRef(0);

  const [messages, setMessages] = useState([]);
  const [interimText, setInterimText] = useState("");
  const [avatarProvider, setAvatarProvider] = useState("anam");
  const [avatarStatus, setAvatarStatus] = useState(AVATAR_STATUS.CONNECTING);
  const [hasLiveStream, setHasLiveStream] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const [aiConfigured, setAiConfigured] = useState(false);
  const [avatarConfigured, setAvatarConfigured] = useState(false);
  const [anamConfigured, setAnamConfigured] = useState(false);
  const [anamAvatarId, setAnamAvatarId] = useState("");
  const [heygenConfigured, setHeygenConfigured] = useState(false);
  const [currentAvatarId, setCurrentAvatarId] = useState("");
  const [currentSandbox, setCurrentSandbox] = useState(true);
  const [keysModalOpen, setKeysModalOpen] = useState(false);

  const [isListening, setIsListening] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isAvatarSpeaking, setIsAvatarSpeaking] = useState(false);

  const addMessage = useCallback((role, text) => {
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      if (role === "system" && last?.role === "system" && last?.text === text) {
        return prev;
      }
      return [
        ...prev,
        {
          id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role,
          text,
          timestamp: role === "system" ? null : formatTime(),
        },
      ];
    });
  }, []);

  const cleanupAvatarSession = useCallback(async () => {
    if (keepAliveRef.current) {
      clearInterval(keepAliveRef.current);
      keepAliveRef.current = null;
    }
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    const existing = avatarSessionRef.current;
    avatarSessionRef.current = null;
    setHasLiveStream(false);
    setIsAvatarSpeaking(false);
    if (existing) {
      try {
        await existing.stop();
      } catch {
        // Ignore teardown errors
      }
    }
    await stopServerAvatarSession();
  }, []);

  const connectSystem = useCallback(async () => {
    if (isConnectingRef.current) return;
    isConnectingRef.current = true;
    manualDisconnectRef.current = false;

    try {
      await cleanupAvatarSession();
      setAvatarStatus(AVATAR_STATUS.CONNECTING);
      setAvatarError("");

      let health;
      try {
        health = await checkBackendHealth();
        setAvatarProvider(health.avatarProvider || "anam");
        setAiConfigured(Boolean(health.aiConfigured));
        setAvatarConfigured(Boolean(health.avatarConfigured));
        setAnamConfigured(Boolean(health.anamConfigured));
        setAnamAvatarId(health.anamAvatarId || "");
        setHeygenConfigured(Boolean(health.heygenConfigured));
        setCurrentAvatarId(health.avatarId || "");
        setCurrentSandbox(Boolean(health.sandbox));
      } catch {
        setAiConfigured(false);
        setAvatarConfigured(false);
        setAvatarStatus(AVATAR_STATUS.ERROR);
        const msg =
          "Cannot reach Express backend on port 5000. Start the backend server and click Reconnect.";
        setAvatarError(msg);
        addMessage("system", msg);
        return;
      }

      if (!health.aiConfigured) {
        addMessage(
          "system",
          "GROQ_API_KEY is missing. Click 'Add Groq Key' to save it securely on the backend."
        );
      }

      if (!health.avatarConfigured) {
        setAvatarStatus(AVATAR_STATUS.DISCONNECTED);
        const missingMsg =
          health.avatarProvider === "anam"
            ? "ANAM_API_KEY is not configured. Get 30 free min/month (no credit card) at https://lab.anam.ai and add it in API Keys."
            : "HEYGEN_API_KEY is not configured. Add it in API Keys to start the LiveAvatar stream.";
        setAvatarError(missingMsg);
        return;
      }

      const tokenData = await requestAvatarSessionToken();
      const activeProvider = tokenData.provider || health.avatarProvider || "anam";
      setAvatarProvider(activeProvider);

      let startedOk = false;

      const client = createAvatarClient({
        provider: activeProvider,
        sessionToken: tokenData.sessionToken,
        videoElementId: "avatar-video",
        videoElement: videoRef.current,
        onStreamReady: () => {
          reconnectAttemptsRef.current = 0;
          setHasLiveStream(true);
          setAvatarStatus(AVATAR_STATUS.CONNECTED);
          setAvatarError("");
        },
        onStateChange: (nextStatus) => {
          setAvatarStatus(nextStatus);
        },
        onDisconnected: (reason, isClientInitiated, isStartFailed) => {
          setHasLiveStream(false);
          setIsAvatarSpeaking(false);

          if (
            manualDisconnectRef.current ||
            isClientInitiated ||
            isStartFailed ||
            !startedOk
          ) {
            setAvatarStatus(
              isStartFailed ? AVATAR_STATUS.ERROR : AVATAR_STATUS.DISCONNECTED
            );
            return;
          }

          if (reconnectAttemptsRef.current < 2) {
            reconnectAttemptsRef.current += 1;
            setAvatarStatus(AVATAR_STATUS.RECONNECTING);
            setAvatarError(`Connection lost (${reason}). Reconnecting...`);
            addMessage("system", `Connection lost (${reason}). Reconnecting...`);
            reconnectTimerRef.current = setTimeout(() => {
              void connectSystem();
            }, 3000);
          } else {
            setAvatarStatus(AVATAR_STATUS.DISCONNECTED);
            setAvatarError(
              `Connection lost (${reason}). Click Retry Connection to reconnect.`
            );
          }
        },
        onAvatarSpeakStart: () => {
          setIsAvatarSpeaking(true);
        },
        onAvatarSpeakEnd: () => {
          setIsAvatarSpeaking(false);
        },
      });

      avatarSessionRef.current = client;
      await client.start();
      startedOk = true;
      reconnectAttemptsRef.current = 0;
      setAvatarStatus(AVATAR_STATUS.CONNECTED);

      keepAliveRef.current = setInterval(() => {
        client.keepAlive().catch(() => {});
      }, 55_000);
    } catch (err) {
      const msg = err.message || "Failed to connect to real-time avatar.";
      setAvatarStatus(AVATAR_STATUS.ERROR);
      setAvatarError(msg);
      addMessage("system", `Avatar error: ${msg}`);
    } finally {
      isConnectingRef.current = false;
    }
  }, [addMessage, cleanupAvatarSession]);

  useEffect(() => {
    const handlePageHide = () => {
      beaconStopAvatarSession();
    };
    window.addEventListener("pagehide", handlePageHide);
    void connectSystem();
    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      manualDisconnectRef.current = true;
      stopSpeechRecognition();
      void cleanupAvatarSession();
    };
  }, [cleanupAvatarSession, connectSystem]);

  const ensureVideoAudioEnabled = useCallback(() => {
    if (videoRef.current && videoRef.current.muted) {
      videoRef.current.muted = false;
      videoRef.current.play().catch(() => {});
    }
  }, []);

  const handleStopSpeaking = useCallback(() => {
    ensureVideoAudioEnabled();
    requestSeqRef.current += 1;
    if (avatarSessionRef.current) {
      try {
        avatarSessionRef.current.interrupt();
      } catch {
        // Ignore interrupt errors if not streaming
      }
    }
    setIsAvatarSpeaking(false);
  }, [ensureVideoAudioEnabled]);

  const handleSendMessage = useCallback(
    async (text) => {
      const cleaned = text.trim();
      if (!cleaned) return;

      handleStopSpeaking();
      setInterimText("");
      addMessage("user", cleaned);
      setIsThinking(true);

      const currentReqId = ++requestSeqRef.current;

      try {
        const data = await sendChatMessage({
          sessionId: sessionIdRef.current,
          message: cleaned,
        });

        if (currentReqId !== requestSeqRef.current) return;

        setIsThinking(false);
        addMessage("assistant", data.reply);

        if (avatarSessionRef.current && avatarStatus === AVATAR_STATUS.CONNECTED) {
          await avatarSessionRef.current.speak(data.reply);
        } else {
          addMessage(
            "system",
            "Avatar is disconnected — response shown as text only until your avatar provider is connected."
          );
        }
      } catch (err) {
        if (currentReqId !== requestSeqRef.current) return;
        setIsThinking(false);
        addMessage("system", err.message || "Failed to generate Groq response.");
      }
    },
    [addMessage, avatarStatus, handleStopSpeaking]
  );

  const sendRef = useRef(handleSendMessage);
  useEffect(() => {
    sendRef.current = handleSendMessage;
  }, [handleSendMessage]);

  const handleToggleMic = useCallback(() => {
    if (isListening) {
      stopSpeechRecognition();
      setIsListening(false);
      setInterimText("");
      if (avatarSessionRef.current && avatarStatus === AVATAR_STATUS.CONNECTED) {
        try {
          avatarSessionRef.current.stopListening();
        } catch {
          // Ignore
        }
      }
      return;
    }

    handleStopSpeaking();

    const started = startSpeechRecognition({
      onFinalTranscript: (transcript) => {
        setInterimText("");
        void sendRef.current(transcript);
      },
      onInterimTranscript: (interim) => {
        if (interim) {
          handleStopSpeaking();
        }
        setInterimText(interim);
      },
      onListeningChange: (listening) => {
        setIsListening(listening);
      },
      onError: (message) => {
        addMessage("system", message);
      },
    });

    if (
      started &&
      avatarSessionRef.current &&
      avatarStatus === AVATAR_STATUS.CONNECTED
    ) {
      try {
        avatarSessionRef.current.startListening();
      } catch {
        // Ignore
      }
    }
  }, [addMessage, avatarStatus, handleStopSpeaking, isListening]);

  const handleClearChat = useCallback(async () => {
    handleStopSpeaking();
    setIsThinking(false);
    setInterimText("");
    setMessages([]);
    await clearChatSession(sessionIdRef.current);
    sessionIdRef.current = createSessionId();
  }, [handleStopSpeaking]);

  const handleSaveKeys = useCallback(
    async (payload) => {
      const result = await saveApiKeys(payload);
      setAvatarProvider(result.avatarProvider || "anam");
      setAiConfigured(Boolean(result.aiConfigured));
      setAvatarConfigured(Boolean(result.avatarConfigured));
      setAnamConfigured(Boolean(result.anamConfigured));
      setAnamAvatarId(result.anamAvatarId || "");
      setHeygenConfigured(Boolean(result.heygenConfigured));
      setCurrentAvatarId(result.avatarId || "");
      setCurrentSandbox(Boolean(result.sandbox));
      addMessage("system", "Settings saved securely on backend. Reconnecting...");
      await connectSystem();
    },
    [addMessage, connectSystem]
  );

  return (
    <main className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-[1400px] flex flex-col lg:flex-row gap-5 lg:h-[min(88vh,780px)]">
        <AvatarPanel
          videoRef={videoRef}
          avatarProvider={avatarProvider}
          avatarStatus={avatarStatus}
          hasLiveStream={hasLiveStream}
          avatarError={avatarError}
          aiConfigured={aiConfigured}
          avatarConfigured={avatarConfigured}
          isListening={isListening}
          isThinking={isThinking}
          isAvatarSpeaking={isAvatarSpeaking}
          onToggleMic={handleToggleMic}
          onReconnect={() => void connectSystem()}
          onStopSpeaking={handleStopSpeaking}
          onOpenKeysModal={() => setKeysModalOpen(true)}
        />

        <ChatPanel
          messages={messages}
          interimText={interimText}
          isThinking={isThinking}
          isListening={isListening}
          isAvatarSpeaking={isAvatarSpeaking}
          onSendMessage={handleSendMessage}
          onToggleMic={handleToggleMic}
          onStopSpeaking={handleStopSpeaking}
          onClearChat={handleClearChat}
        />
      </div>

      <ApiKeysModal
        isOpen={keysModalOpen}
        avatarProvider={avatarProvider}
        aiConfigured={aiConfigured}
        anamConfigured={anamConfigured}
        anamAvatarId={anamAvatarId}
        heygenConfigured={heygenConfigured}
        currentAvatarId={currentAvatarId}
        currentSandbox={currentSandbox}
        onClose={() => setKeysModalOpen(false)}
        onSave={handleSaveKeys}
      />
    </main>
  );
}
