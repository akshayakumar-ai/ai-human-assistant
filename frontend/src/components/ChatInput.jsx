import { useState } from "react";
import { Mic, MicOff, Send, Square } from "lucide-react";

export function ChatInput({
  onSend,
  onToggleMic,
  onStopSpeaking,
  isListening,
  isAvatarSpeaking,
  disabled = false,
}) {
  const [text, setText] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setText("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-3 bg-[#090f1d]/90 border-t border-white/[0.06] flex items-center gap-2"
    >
      <button
        type="button"
        onClick={onToggleMic}
        title={isListening ? "Turn microphone off" : "Turn microphone on"}
        aria-label={isListening ? "Turn microphone off" : "Turn microphone on"}
        className={`p-2.5 rounded-xl border transition-all cursor-pointer shrink-0 ${
          isListening
            ? "bg-sky-500/20 border-sky-400/40 text-sky-300 animate-pulse"
            : "bg-[#141d30] hover:bg-[#1c2842] border-white/[0.08] text-slate-300"
        }`}
      >
        {isListening ? (
          <Mic className="w-4 h-4" />
        ) : (
          <MicOff className="w-4 h-4 text-slate-400" />
        )}
      </button>

      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={disabled}
        placeholder="Type a message..."
        className="flex-1 min-w-0 bg-[#11192b] border border-white/[0.07] focus:border-sky-400/50 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none transition-colors"
      />

      {isAvatarSpeaking && (
        <button
          type="button"
          onClick={onStopSpeaking}
          title="Stop speaking"
          aria-label="Stop speaking"
          className="p-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-300 transition-colors cursor-pointer shrink-0"
        >
          <Square className="w-4 h-4 fill-current" />
        </button>
      )}

      <button
        type="submit"
        disabled={disabled || !text.trim()}
        aria-label="Send message"
        className="p-2.5 rounded-xl bg-[#1e3a60] hover:bg-[#274b7c] text-white border border-sky-400/20 disabled:opacity-40 disabled:hover:bg-[#1e3a60] transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
      >
        <Send className="w-4 h-4" />
      </button>
    </form>
  );
}
