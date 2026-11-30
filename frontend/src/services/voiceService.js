let activeRecognition = null;
let pulseInterval = null;

export function isSpeechRecognitionSupported() {
  if (typeof window === "undefined") return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function startSpeechRecognition({
  onFinalTranscript,
  onInterimTranscript,
  onListeningChange,
  onError,
}) {
  if (typeof window === "undefined") return false;

  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    onError?.("Speech recognition is not supported in this browser. Try Chrome or Edge.");
    return false;
  }

  stopSpeechRecognition();

  const recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = "en-US";

  recognition.onstart = () => {
    onListeningChange?.(true);
  };

  recognition.onresult = (event) => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const result = event.results[i];
      const transcript = result[0]?.transcript || "";
      if (result.isFinal) {
        const cleaned = transcript.trim();
        if (cleaned) {
          onFinalTranscript?.(cleaned);
        }
      } else {
        interim += transcript;
      }
    }
    onInterimTranscript?.(interim.trim());
  };

  recognition.onerror = (event) => {
    if (event.error === "no-speech" || event.error === "aborted") {
      return;
    }
    if (event.error === "not-allowed" || event.error === "service-not-allowed") {
      onListeningChange?.(false);
      onError?.("Microphone permission was denied. Allow mic access in your browser.");
      return;
    }
    onError?.(`Microphone error: ${event.error}`);
  };

  recognition.onend = () => {
    activeRecognition = null;
    onListeningChange?.(false);
  };

  try {
    recognition.start();
    activeRecognition = recognition;
    return true;
  } catch (err) {
    onListeningChange?.(false);
    onError?.(err?.message || "Could not start microphone.");
    return false;
  }
}

export function stopSpeechRecognition() {
  if (activeRecognition) {
    try {
      activeRecognition.onend = null;
      activeRecognition.stop();
    } catch {
      // Ignore stop errors
    }
    activeRecognition = null;
  }
}

function pickMaleEnglishVoice() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const preferredNames = [
    "Microsoft Andrew",
    "Microsoft Guy",
    "Microsoft Christopher",
    "Microsoft Ryan",
    "Google UK English Male",
    "Microsoft David",
    "Daniel",
    "Alex",
  ];

  for (const name of preferredNames) {
    const match = voices.find(
      (v) => v.lang.startsWith("en") && v.name.toLowerCase().includes(name.toLowerCase())
    );
    if (match) return match;
  }

  return voices.find((v) => v.lang.startsWith("en")) || voices[0];
}

export function stopSpeaking() {
  if (pulseInterval) {
    clearInterval(pulseInterval);
    pulseInterval = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel errors
    }
  }
}

export function speakText(text, { onStart, onLipLevel, onEnd }) {
  stopSpeaking();

  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  const voice = pickMaleEnglishVoice();
  if (voice) {
    utterance.voice = voice;
  }
  utterance.rate = 1.02;
  utterance.pitch = 0.98;

  let lastBoundaryAt = 0;

  utterance.onstart = () => {
    onStart?.();
    // Smooth rhythmic lip driver between speech boundary events
    pulseInterval = setInterval(() => {
      const sinceBoundary = Date.now() - lastBoundaryAt;
      const base = sinceBoundary < 180 ? 0.85 : 0.45;
      const level = Math.min(1, Math.max(0.12, base * (0.55 + Math.random() * 0.65)));
      onLipLevel?.(level);
    }, 75);
  };

  utterance.onboundary = () => {
    lastBoundaryAt = Date.now();
    onLipLevel?.(0.95);
  };

  utterance.onend = () => {
    if (pulseInterval) {
      clearInterval(pulseInterval);
      pulseInterval = null;
    }
    onLipLevel?.(0);
    onEnd?.();
  };

  utterance.onerror = () => {
    if (pulseInterval) {
      clearInterval(pulseInterval);
      pulseInterval = null;
    }
    onLipLevel?.(0);
    onEnd?.();
  };

  // Chromium workaround: voices sometimes populate asynchronously
  if (window.speechSynthesis.getVoices().length === 0) {
    window.speechSynthesis.onvoiceschanged = () => {
      const v = pickMaleEnglishVoice();
      if (v) utterance.voice = v;
    };
  }

  window.speechSynthesis.speak(utterance);
}
