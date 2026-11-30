import { AlertCircle, KeyRound, Loader2, RefreshCw, VideoOff } from "lucide-react";
import { AVATAR_STATUS } from "../services/avatarService";
import { AvatarControls } from "./AvatarControls";

export function AvatarPanel({
  videoRef,
  avatarProvider,
  avatarStatus,
  hasLiveStream,
  avatarError,
  aiConfigured,
  avatarConfigured,
  isListening,
  isThinking,
  isAvatarSpeaking,
  onToggleMic,
  onReconnect,
  onStopSpeaking,
  onOpenKeysModal,
}) {
  const providerLabel =
    avatarProvider === "anam" ? "Anam AI WebRTC" : "HeyGen LiveAvatar WebRTC";

  const statusMeta = {
    [AVATAR_STATUS.CONNECTED]: {
      label: avatarProvider === "anam" ? "Anam Avatar Connected" : "LiveAvatar Connected",
      dot: "bg-emerald-400",
      pill: "text-emerald-300 border-emerald-500/30 bg-emerald-950/60",
    },
    [AVATAR_STATUS.CONNECTING]: {
      label: "Connecting Avatar...",
      dot: "bg-amber-400 animate-pulse",
      pill: "text-amber-200 border-amber-400/30 bg-black/60",
    },
    [AVATAR_STATUS.RECONNECTING]: {
      label: "Reconnecting...",
      dot: "bg-amber-400 animate-pulse",
      pill: "text-amber-200 border-amber-400/30 bg-black/60",
    },
    [AVATAR_STATUS.ERROR]: {
      label: "Avatar Connection Error",
      dot: "bg-rose-400",
      pill: "text-rose-200 border-rose-500/30 bg-rose-950/60",
    },
    [AVATAR_STATUS.DISCONNECTED]: {
      label: "Avatar Disconnected",
      dot: "bg-rose-400",
      pill: "text-slate-200 border-white/15 bg-black/60",
    },
  }[avatarStatus] || {
    label: "Avatar Disconnected",
    dot: "bg-rose-400",
    pill: "text-slate-200 border-white/15 bg-black/60",
  };

  const isConnecting =
    avatarStatus === AVATAR_STATUS.CONNECTING ||
    avatarStatus === AVATAR_STATUS.RECONNECTING;

  const bottomStateLabel = isAvatarSpeaking
    ? "SPEAKING"
    : isListening
    ? "LISTENING"
    : isThinking
    ? "THINKING"
    : hasLiveStream && avatarStatus === AVATAR_STATUS.CONNECTED
    ? "LIVE WEBRTC READY"
    : "AVATAR DISCONNECTED";

  return (
    <section className="flex flex-col min-w-0 flex-1">
      {/* 16:9 Real-Time WebRTC Video Stage */}
      <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-[#0b111e] border border-white/[0.08] shadow-[0_24px_60px_rgba(0,0,0,0.6)]">
        <video
          id="avatar-video"
          ref={videoRef}
          autoPlay
          playsInline
          className={`w-full h-full object-cover transition-opacity duration-300 ${
            hasLiveStream && avatarStatus === AVATAR_STATUS.CONNECTED
              ? "opacity-100"
              : "opacity-0 pointer-events-none absolute inset-0"
          }`}
        />

        {/* Honest Disconnected / Connecting / Error Overlay */}
        {(!hasLiveStream || avatarStatus !== AVATAR_STATUS.CONNECTED) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#0e1525] via-[#0a101d] to-[#070b14]">
            <div className="w-14 h-14 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mb-4">
              {isConnecting ? (
                <Loader2 className="w-7 h-7 text-sky-400 animate-spin" />
              ) : avatarStatus === AVATAR_STATUS.ERROR ? (
                <AlertCircle className="w-7 h-7 text-rose-400" />
              ) : (
                <VideoOff className="w-7 h-7 text-slate-400" />
              )}
            </div>

            <h2 className="text-base sm:text-lg font-semibold text-slate-100">
              {isConnecting
                ? "Connecting to Realistic Human Avatar Stream..."
                : "Realistic Human Avatar Disconnected"}
            </h2>

            <p className="mt-2 max-w-md text-xs sm:text-sm text-slate-400 leading-relaxed">
              {avatarError ||
                "Configure Anam AI (30 free min/month, no credit card) or HeyGen LiveAvatar in API Keys to stream a real human avatar."}
            </p>

            {!isConnecting && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={onOpenKeysModal}
                  className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold bg-[#1e3a60] hover:bg-[#274b7c] text-white border border-sky-400/25 transition-colors cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Configure API Keys</span>
                </button>

                <button
                  type="button"
                  onClick={onReconnect}
                  className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 border border-white/10 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry Connection</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Top-left Status Pill */}
        <div className="absolute top-3.5 left-3.5 z-20 pointer-events-none">
          <span
            className={`inline-flex items-center gap-2 rounded-full backdrop-blur-md border px-3 py-1 text-[11px] font-semibold tracking-wider uppercase ${statusMeta.pill}`}
          >
            <span className={`w-2 h-2 rounded-full ${statusMeta.dot}`} />
            <span>{statusMeta.label}</span>
          </span>
        </div>

        {/* Top-right Provider Pill */}
        <div className="absolute top-3.5 right-3.5 z-20 pointer-events-none">
          <span className="inline-flex items-center rounded-full bg-black/55 backdrop-blur-md border border-white/10 px-3 py-1 text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
            {providerLabel}
          </span>
        </div>

        {/* Bottom-left Live State Pill */}
        <div className="absolute bottom-3.5 left-3.5 z-20 pointer-events-none">
          <span className="inline-flex items-center gap-2 rounded-full bg-black/60 backdrop-blur-md border border-white/10 px-3 py-1 text-[11px] font-semibold tracking-wider text-slate-200 uppercase">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isAvatarSpeaking
                  ? "bg-emerald-400 animate-pulse"
                  : isListening
                  ? "bg-sky-400 animate-ping"
                  : isThinking
                  ? "bg-amber-400 animate-pulse"
                  : statusMeta.dot
              }`}
            />
            <span>{bottomStateLabel}</span>
          </span>
        </div>
      </div>

      {/* Controls below the video frame */}
      <AvatarControls
        isListening={isListening}
        isAvatarSpeaking={isAvatarSpeaking}
        avatarStatus={avatarStatus}
        aiConfigured={aiConfigured}
        avatarConfigured={avatarConfigured}
        onToggleMic={onToggleMic}
        onReconnect={onReconnect}
        onStopSpeaking={onStopSpeaking}
        onOpenKeysModal={onOpenKeysModal}
      />
    </section>
  );
}
