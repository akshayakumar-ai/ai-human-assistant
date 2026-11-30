import { KeyRound, Mic, MicOff, RefreshCw, Square } from "lucide-react";
import { AVATAR_STATUS } from "../services/avatarService";

export function AvatarControls({
  isListening,
  isAvatarSpeaking,
  avatarStatus,
  aiConfigured,
  avatarConfigured,
  onToggleMic,
  onReconnect,
  onStopSpeaking,
  onOpenKeysModal,
}) {
  const isConnecting =
    avatarStatus === AVATAR_STATUS.CONNECTING ||
    avatarStatus === AVATAR_STATUS.RECONNECTING;

  const needsKeys = !aiConfigured || !avatarConfigured;

  return (
    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
      {/* Left primary controls */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleMic}
          className={`relative inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium border transition-all duration-200 cursor-pointer ${
            isListening
              ? "bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border-sky-400/40 shadow-[0_0_20px_rgba(56,189,248,0.18)]"
              : "bg-[#151e30]/90 hover:bg-[#1e2a42] text-slate-200 border-white/10"
          }`}
        >
          {isListening && (
            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-sky-400" />
            </span>
          )}
          {isListening ? (
            <Mic className="w-4 h-4 text-sky-300" />
          ) : (
            <MicOff className="w-4 h-4 text-slate-400" />
          )}
          <span>{isListening ? "Mic on" : "Mic off"}</span>
        </button>

        <button
          type="button"
          onClick={onStopSpeaking}
          disabled={!isAvatarSpeaking}
          title="Interrupt / stop avatar speaking"
          className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium bg-[#151e30]/90 hover:bg-[#1e2a42] text-slate-300 border border-white/10 disabled:opacity-40 disabled:hover:bg-[#151e30]/90 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <Square className="w-3.5 h-3.5 fill-current" />
          <span>Stop Speaking</span>
        </button>
      </div>

      {/* Right API Keys + Reconnect controls */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenKeysModal}
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium border transition-colors cursor-pointer ${
            needsKeys
              ? "bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border-amber-400/35"
              : "bg-[#151e30]/90 hover:bg-[#1e2a42] text-slate-300 border-white/10"
          }`}
        >
          <KeyRound className="w-4 h-4" />
          <span>{!aiConfigured ? "Add Groq Key" : "API Keys & Avatars"}</span>
        </button>

        <button
          type="button"
          onClick={onReconnect}
          disabled={isConnecting}
          className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium bg-[#19253b]/90 hover:bg-[#23324f] text-slate-200 border border-white/10 disabled:opacity-50 transition-colors cursor-pointer disabled:cursor-wait"
        >
          <RefreshCw
            className={`w-4 h-4 text-slate-300 ${isConnecting ? "animate-spin" : ""}`}
          />
          <span>Reconnect</span>
        </button>
      </div>
    </div>
  );
}
