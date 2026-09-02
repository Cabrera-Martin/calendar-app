import { useCallback, useEffect, useRef, useState } from "react";

const SpeechRecognitionAPI =
  typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

const ERROR_MESSAGES = {
  "not-supported": "Voice input isn't supported in this browser. Try Chrome or Edge.",
  "not-allowed": "Microphone access denied. Allow it in your browser settings.",
  "permission-denied": "Microphone access denied. Allow it in your browser settings.",
  "no-speech": "Didn't catch that — try again.",
  "audio-capture": "No microphone found.",
  network: "Network error during voice recognition.",
};

// Wraps the browser's built-in SpeechRecognition (Web Speech API) — no backend or API key needed.
export function useVoiceInput({ lang, onResult }) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState(null);
  const recognitionRef = useRef(null);

  useEffect(() => () => recognitionRef.current?.stop(), []);

  const start = useCallback(() => {
    if (!SpeechRecognitionAPI) {
      setError(ERROR_MESSAGES["not-supported"]);
      return;
    }
    setError(null);
    const recognition = new SpeechRecognitionAPI();
    recognition.lang = lang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = e => {
      const transcript = e.results[0][0].transcript;
      onResult?.(transcript);
    };
    recognition.onerror = e => {
      setError(ERROR_MESSAGES[e.error] || "Voice input error — try again.");
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  }, [lang, onResult]);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  return { listening, error, start, stop, supported: !!SpeechRecognitionAPI };
}
