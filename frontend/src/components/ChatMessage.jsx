export function ChatMessage({ message }) {
  if (message.role === "system") {
    return (
      <div className="text-center text-xs text-slate-400/80 py-1.5 px-3 select-none">
        {message.text}
      </div>
    );
  }

  const isUser = message.role === "user";

  return (
    <div className={`flex flex-col ${isUser ? "items-end" : "items-start"} gap-1`}>
      <div
        className={`rounded-xl px-4 py-2.5 text-sm leading-relaxed max-w-[85%] break-words shadow-sm ${
          isUser
            ? "bg-[#1e3a60] text-slate-100 rounded-br-sm"
            : "bg-[#182236] text-slate-200 border border-white/[0.05] rounded-bl-sm"
        }`}
      >
        {message.text}
      </div>
      {message.timestamp && (
        <span className="text-[11px] text-slate-500 px-1">
          {message.timestamp}
        </span>
      )}
    </div>
  );
}
