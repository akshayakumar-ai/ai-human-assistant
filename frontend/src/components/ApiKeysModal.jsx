import { useEffect, useState } from "react";
import { CheckCircle2, Eye, EyeOff, KeyRound, Search, X } from "lucide-react";
import { API_CONFIG } from "../config/apiConfig";

const DEFAULT_LIVEAVATAR_ID = "dd73ea75-1218-4ef3-92ce-606d5f7fbc0a";

export function ApiKeysModal({
  isOpen,
  avatarProvider,
  aiConfigured,
  anamConfigured,
  anamAvatarId: initialAnamAvatarId,
  heygenConfigured,
  currentAvatarId,
  currentSandbox,
  onClose,
  onSave,
}) {
  const [selectedProvider, setSelectedProvider] = useState(
    avatarProvider || "anam"
  );
  const [groqApiKey, setGroqApiKey] = useState("");
  const [anamApiKey, setAnamApiKey] = useState("");
  const [anamAvatarId, setAnamAvatarId] = useState(initialAnamAvatarId || "");
  const [heygenApiKey, setHeygenApiKey] = useState("");
  const [heygenAvatarId, setHeygenAvatarId] = useState(
    currentAvatarId || DEFAULT_LIVEAVATAR_ID
  );
  const [heygenSandbox, setHeygenSandbox] = useState(
    typeof currentSandbox === "boolean" ? currentSandbox : true
  );

  const [showKey, setShowKey] = useState(false);
  const [avatars, setAvatars] = useState([]);
  const [avatarSearch, setAvatarSearch] = useState("");
  const [loadingAvatars, setLoadingAvatars] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setSelectedProvider(avatarProvider || "anam");
    setAnamAvatarId(initialAnamAvatarId || "");
    setHeygenAvatarId(currentAvatarId || DEFAULT_LIVEAVATAR_ID);
    setHeygenSandbox(
      typeof currentSandbox === "boolean" ? currentSandbox : true
    );
    setError("");
  }, [
    avatarProvider,
    currentAvatarId,
    currentSandbox,
    initialAnamAvatarId,
    isOpen,
  ]);

  // Load avatar gallery for the selected provider when its key is configured
  useEffect(() => {
    if (!isOpen) return;

    const hasKey =
      selectedProvider === "anam" ? anamConfigured : heygenConfigured;

    if (!hasKey) {
      setAvatars([]);
      return;
    }

    let cancelled = false;
    setLoadingAvatars(true);
    fetch(
      `${API_CONFIG.baseUrl}/api/avatar/public?provider=${selectedProvider}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        const list = data?.avatars?.results || [];
        setAvatars(list);
      })
      .catch(() => {
        if (!cancelled) setAvatars([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingAvatars(false);
      });

    return () => {
      cancelled = true;
    };
  }, [anamConfigured, heygenConfigured, isOpen, selectedProvider]);

  if (!isOpen) return null;

  const activeAvatarId =
    selectedProvider === "anam" ? anamAvatarId : heygenAvatarId;

  const filteredAvatars = avatars.filter((a) =>
    (a.name || "").toLowerCase().includes(avatarSearch.trim().toLowerCase())
  );

  const handleSelectAvatar = (id) => {
    if (selectedProvider === "anam") {
      setAnamAvatarId(id);
    } else {
      setHeygenAvatarId(id);
      setHeygenSandbox(id === DEFAULT_LIVEAVATAR_ID);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await onSave({
        avatarProvider: selectedProvider,
        groqApiKey,
        anamApiKey,
        anamAvatarId,
        heygenApiKey,
        heygenAvatarId,
        heygenSandbox,
      });
      setGroqApiKey("");
      setAnamApiKey("");
      setHeygenApiKey("");
      onClose();
    } catch (err) {
      setError(err.message || "Failed to save API keys.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl bg-[#0d1526] border border-white/10 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-400/30 flex items-center justify-center">
              <KeyRound className="w-4 h-4 text-sky-300" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                Avatar Provider &amp; API Keys
              </h3>
              <p className="text-[11px] text-slate-400">
                Saved securely on the Node.js backend (`backend/.env`).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-5 space-y-4 overflow-y-auto chat-scroll"
        >
          {/* Provider Switcher */}
          <div>
            <label className="block text-xs font-medium text-slate-200 mb-2">
              Choose Real-Time Avatar Provider
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedProvider("anam")}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  selectedProvider === "anam"
                    ? "bg-sky-500/15 border-sky-400/60 text-white"
                    : "bg-[#080d18] border-white/10 text-slate-300 hover:border-white/20"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">Anam AI</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/25">
                    30 Free Min/Mo
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  No credit card · Multiple realistic avatars unlocked
                </p>
              </button>

              <button
                type="button"
                onClick={() => setSelectedProvider("liveavatar")}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  selectedProvider === "liveavatar"
                    ? "bg-sky-500/15 border-sky-400/60 text-white"
                    : "bg-[#080d18] border-white/10 text-slate-300 hover:border-white/20"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">HeyGen LiveAvatar</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/25">
                    Wayne Free
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Sandbox Wayne free · Other avatars require credits
                </p>
              </button>
            </div>
          </div>

          {/* Searchable Avatar Gallery */}
          {(selectedProvider === "anam" ? anamConfigured : heygenConfigured) && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-200">
                  Select Avatar ({filteredAvatars.length} available)
                </label>
                {loadingAvatars && (
                  <span className="text-[11px] text-sky-400">
                    Loading avatars...
                  </span>
                )}
              </div>

              <div className="relative mb-2">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={avatarSearch}
                  onChange={(e) => setAvatarSearch(e.target.value)}
                  placeholder="Search realistic avatars..."
                  className="w-full rounded-xl bg-[#080d18] border border-white/10 focus:border-sky-400/50 pl-9 pr-3.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
                />
              </div>

              {filteredAvatars.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto chat-scroll pr-1">
                  {filteredAvatars.slice(0, 60).map((avatar) => {
                    const isSelected = activeAvatarId === avatar.id;
                    const isFree =
                      selectedProvider === "anam" ||
                      avatar.id === DEFAULT_LIVEAVATAR_ID;
                    return (
                      <button
                        key={avatar.id}
                        type="button"
                        onClick={() => handleSelectAvatar(avatar.id)}
                        className={`flex items-center gap-2 p-2 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? "bg-sky-500/20 border-sky-400/60 text-white"
                            : "bg-[#080d18] border-white/[0.07] hover:border-white/20 text-slate-300"
                        }`}
                      >
                        {avatar.preview_url ? (
                          <img
                            src={avatar.preview_url}
                            alt={avatar.name}
                            className="w-9 h-9 rounded-lg object-cover shrink-0 bg-slate-800"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-lg bg-slate-800 shrink-0 flex items-center justify-center text-xs font-semibold text-slate-300">
                            {(avatar.name || "A").slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium truncate">
                            {avatar.name}
                          </p>
                          <p
                            className={`text-[10px] truncate ${
                              isFree ? "text-emerald-400" : "text-amber-400/90"
                            }`}
                          >
                            {selectedProvider === "anam"
                              ? "Free Tier"
                              : isFree
                              ? "Sandbox Free"
                              : "Needs Credits"}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Selected Avatar ID */}
          {selectedProvider === "anam" ? (
            <div>
              <label className="block text-xs font-medium text-slate-200 mb-1.5">
                Anam Avatar ID (optional — auto-selects if blank)
              </label>
              <input
                type="text"
                value={anamAvatarId}
                onChange={(e) => setAnamAvatarId(e.target.value)}
                placeholder="Auto-select or pick from gallery once ANAM_API_KEY is saved"
                className="w-full rounded-xl bg-[#080d18] border border-white/10 focus:border-sky-400/50 px-3.5 py-2 text-xs font-mono text-slate-200 placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-200 mb-1.5">
                  LiveAvatar ID (UUID)
                </label>
                <input
                  type="text"
                  value={heygenAvatarId}
                  onChange={(e) => setHeygenAvatarId(e.target.value)}
                  placeholder={DEFAULT_LIVEAVATAR_ID}
                  className="w-full rounded-xl bg-[#080d18] border border-white/10 focus:border-sky-400/50 px-3.5 py-2 text-xs font-mono text-slate-200 focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={heygenSandbox}
                  onChange={(e) => setHeygenSandbox(e.target.checked)}
                  className="rounded border-white/20 bg-[#080d18]"
                />
                <span>
                  Use LiveAvatar Sandbox Mode (free testing; Wayne only)
                </span>
              </label>
            </>
          )}

          <hr className="border-white/[0.06]" />

          {/* Provider API Key */}
          {selectedProvider === "anam" ? (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-200">
                  Anam AI API Key (`ANAM_API_KEY`)
                </label>
                <span className="inline-flex items-center gap-1 text-[11px]">
                  {anamConfigured ? (
                    <span className="text-emerald-400 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Saved
                    </span>
                  ) : (
                    <a
                      href="https://lab.anam.ai"
                      target="_blank"
                      rel="noreferrer"
                      className="text-sky-400 hover:underline"
                    >
                      Get 30 free min/mo (no card) →
                    </a>
                  )}
                </span>
              </div>
              <div className="relative">
                <input
                  type={showKey ? "text" : "password"}
                  value={anamApiKey}
                  onChange={(e) => setAnamApiKey(e.target.value)}
                  placeholder="Paste ANAM_API_KEY from lab.anam.ai (leave blank to keep existing)"
                  autoComplete="new-password"
                  className="w-full rounded-xl bg-[#080d18] border border-white/10 focus:border-sky-400/50 pl-3.5 pr-10 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  {showKey ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-200">
                  LiveAvatar API Key (from app.liveavatar.com/developers)
                </label>
                <span className="inline-flex items-center gap-1 text-[11px]">
                  {heygenConfigured ? (
                    <span className="text-emerald-400 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Saved
                    </span>
                  ) : (
                    <a
                      href="https://app.liveavatar.com/developers"
                      target="_blank"
                      rel="noreferrer"
                      className="text-sky-400 hover:underline"
                    >
                      Get LiveAvatar key →
                    </a>
                  )}
                </span>
              </div>
              <div className="relative">
                <input
                  type={showKey ? "text" : "password"}
                  value={heygenApiKey}
                  onChange={(e) => setHeygenApiKey(e.target.value)}
                  placeholder="Paste LiveAvatar API key (leave blank to keep existing)"
                  autoComplete="new-password"
                  className="w-full rounded-xl bg-[#080d18] border border-white/10 focus:border-sky-400/50 pl-3.5 pr-10 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  {showKey ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Groq Key */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-200">
                Groq API Key
              </label>
              <span className="inline-flex items-center gap-1 text-[11px]">
                {aiConfigured ? (
                  <span className="text-emerald-400 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Configured
                  </span>
                ) : (
                  <a
                    href="https://console.groq.com/keys"
                    target="_blank"
                    rel="noreferrer"
                    className="text-sky-400 hover:underline"
                  >
                    Get free key →
                  </a>
                )}
              </span>
            </div>
            <input
              type="password"
              value={groqApiKey}
              onChange={(e) => setGroqApiKey(e.target.value)}
              placeholder="Leave blank to keep existing key"
              autoComplete="new-password"
              className="w-full rounded-xl bg-[#080d18] border border-white/10 focus:border-sky-400/50 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-400/30 px-3.5 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-300 hover:bg-white/10 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#1e3a60] hover:bg-[#274b7c] text-white border border-sky-400/25 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {saving ? "Saving & Connecting..." : "Save & Connect"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
