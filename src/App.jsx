import { useCallback, useState } from "react";
import "./App.css";
import { parseEvent, buildCalendarURL } from "./lib/eventParser";
import { useVoiceInput } from "./lib/useVoiceInput";

const VOICE_LANGS = { es: "es-AR", en: "en-US" };

export default function App() {
  const [input, setInput] = useState("");
  const [status, setStatus] = useState("idle");
  const [parsed, setParsed] = useState(null);
  const [voiceLang, setVoiceLang] = useState(() => localStorage.getItem("voiceLang") || "es");

  const handleVoiceResult = useCallback(transcript => {
    setInput(transcript);
    setParsed(parseEvent(transcript));
    setStatus("preview");
  }, []);

  const voice = useVoiceInput({ lang: VOICE_LANGS[voiceLang], onResult: handleVoiceResult });

  function selectVoiceLang(l) {
    setVoiceLang(l);
    localStorage.setItem("voiceLang", l);
  }

  function handleParse() {
    if (!input.trim()) return;
    setParsed(parseEvent(input));
    setStatus("preview");
  }

  function handleReset() {
    setInput("");
    setParsed(null);
    setStatus("idle");
  }

  function updateField(field, value) {
    setParsed(prev => ({ ...prev, [field]: value }));
  }

  const titleValid = parsed?.title?.trim().length > 0;

  return (
    <div className="app-shell">
      <div className="app-inner">
        <div className="app-header">
          <div className="app-icon">📅</div>
          <h1 className="app-title">Quick Add Event</h1>
          <p className="app-subtitle">Describe your event in plain language</p>
        </div>

        {status === "idle" && (
          <div className="card">
            <p className="card-label">Event description</p>
            <textarea
              className="textarea"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleParse();
                }
              }}
              placeholder="CONSULTA 28/04/26 - 19:15hs. en Clinica Setiembre"
              autoFocus
            />

            {voice.supported && (
              <div className="voice-row">
                <div className="lang-toggle">
                  <button
                    className={`lang-btn${voiceLang === "es" ? " active" : ""}`}
                    onClick={() => selectVoiceLang("es")}
                  >
                    ES
                  </button>
                  <button
                    className={`lang-btn${voiceLang === "en" ? " active" : ""}`}
                    onClick={() => selectVoiceLang("en")}
                  >
                    EN
                  </button>
                </div>
                <button
                  className={`mic-btn${voice.listening ? " listening" : ""}`}
                  onClick={() => (voice.listening ? voice.stop() : voice.start())}
                  type="button"
                >
                  🎤 {voice.listening ? "Listening…" : "Speak"}
                </button>
              </div>
            )}
            {voice.error && <p className="voice-error">{voice.error}</p>}

            <button className="btn btn-primary" onClick={handleParse} disabled={!input.trim()}>
              Parse Event →
            </button>
          </div>
        )}

        {status === "preview" && parsed && (
          <div className="card">
            <p className="preview-label">Confirm event</p>

            <div className="field-title">
              <p className="field-tag">Title</p>
              <input
                className="field-input field-input-title"
                value={parsed.title}
                onChange={e => updateField("title", e.target.value)}
                placeholder="Event title"
              />
            </div>

            <div className="field-grid">
              <div className="field-box">
                <p className="field-tag">📅 Date</p>
                <input
                  className="field-input field-input-body"
                  type="date"
                  value={parsed.date}
                  onChange={e => updateField("date", e.target.value)}
                />
              </div>
              <div className="field-box">
                <p className="field-tag">🕐 Time</p>
                <div className="time-row">
                  <input
                    className="field-input field-input-body"
                    type="time"
                    value={parsed.time || ""}
                    onChange={e => updateField("time", e.target.value || null)}
                  />
                  {parsed.time && (
                    <button className="time-clear" onClick={() => updateField("time", null)}>
                      clear
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="field-box" style={{ marginBottom: "12px" }}>
              <p className="field-tag">📍 Location</p>
              <input
                className="field-input field-input-body"
                value={parsed.location || ""}
                onChange={e => updateField("location", e.target.value || null)}
                placeholder="No location"
              />
            </div>

            <div className="actions-row">
              <button className="btn-secondary" onClick={handleReset}>← Edit</button>
              <a
                className={`btn-confirm${titleValid ? "" : " btn-confirm-disabled"}`}
                href={titleValid ? buildCalendarURL(parsed) : undefined}
                target="_blank"
                rel="noopener noreferrer"
                aria-disabled={!titleValid}
                onClick={e => { if (!titleValid) e.preventDefault(); }}
              >
                Add to Google Calendar 📅
              </a>
            </div>
            <p className="hint">Opens Google Calendar — tap Save to confirm</p>
          </div>
        )}
      </div>
    </div>
  );
}
