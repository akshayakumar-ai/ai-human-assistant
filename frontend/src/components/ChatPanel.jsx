import { useEffect, useRef } from "react";
import { MessageSquare, Trash2 } from "lucide-react";
import { ChatMessage } from "./ChatMessage";
import { ChatInput } from "./ChatInput";

function ThinkingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="bg-[#182236] border border-white/[0.05] rounded-xl rounded-bl-sm px-4 py-3 inline-flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-slate-400 typing-dot-1" />
        <span className="w-2 h-2 rounded-full bg-slate-400 typing-dot-2" />
        <span className="w-2 h-2 rounded-full bg-slate-400 typing-dot-3" />
      </div>
    </div>
  );
}

export function ChatPanel({
  messages,
  interimText,
  isThinking,
  isListening,
  isAvatarSpeaking,
  onSendMessage,
  onToggleMic,
  onStopSpeaking,
  onClearChat,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking, interimText]);

  return (
    <aside className="w-full lg:w-[400px] xl:w-[430px] h-[520px] lg:h-full shrink-0 flex flex-col bg-[#0d1526]/90 backdrop-blur-md border border-white/[0.08] rounded-2xl overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
      {/* Chat Header */}
      <div className="px-4 py-3 border-b border-white/[0.06] bg-[#0a101e]/80 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#192640] border border-white/[0.08] flex items-center justify-center">
            <MessageSquare className="w-4 h-4 text-sky-300" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-100 leading-tight">
              AI Assistant Chat
            </h2>
            <p className="text-[11px] text-slate-400">
              Live conversation &amp; voice transcript
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClearChat}
          title="Clear chat and reset memory"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear</span>
        </button>
      </div>

      {/* Scrollable Conversation History */}
      <div className="flex-1 overflow-y-auto chat-scroll p-4 flex flex-col gap-3">
        {messages.length === 0 && !isThinking ? (
          <div className="my-auto text-center px-6">
            <p className="text-sm text-slate-300 font-medium">
              Start a conversation
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Type a message below or click <span className="text-slate-300">Mic off</span> to speak.
            </p>
          </div>
        ) : (
          messages.map((msg) => <ChatMessage key={msg.id} message={msg} />)
        )}

        {interimText && (
          <div className="flex justify-end">
            <div className="rounded-xl rounded-br-sm px-4 py-2 text-sm bg-[#1e3a60]/50 border border-sky-400/25 text-slate-300 italic max-w-[85%]">
              {interimText}...
            </div>
          </div>
        )}

        {isThinking && <ThinkingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* Bottom Input Bar */}
      <ChatInput
        onSend={onSendMessage}
        onToggleMic={onToggleMic}
        onStopSpeaking={onStopSpeaking}
        isListening={isListening}
        isAvatarSpeaking={isAvatarSpeaking}
        disabled={isThinking}
      />
    </aside>
  );
}
