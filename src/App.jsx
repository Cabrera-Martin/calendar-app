import { useState } from "react";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const MONTH_MAP = {
  jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12,
  january:1,february:2,march:3,april:4,june:6,july:7,august:8,september:9,october:10,november:11,december:12,
  enero:1,febrero:2,marzo:3,abril:4,mayo:5,junio:6,julio:7,agosto:8,septiembre:9,octubre:10,noviembre:11,diciembre:12
};
const DAY_NAMES_EN = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"];
const DAY_ES_TO_INDEX = { domingo:0,lunes:1,martes:2,"miércoles":3,miercoles:3,jueves:4,viernes:5,"sábado":6,sabado:6 };

// Location keywords in Spanish and English
const LOCATION_KEYWORDS = /\b(en\s+|at\s+|@\s*|clinica|clínica|hospital|clinic|center|centre|centro|consultorio|farmacia|pharmacy|school|colegio|gym|gimnasio|office|oficina)/i;

function parseEvent(text) {
  const lower = text.toLowerCase();
  const today = new Date();
  let date = null;
  let time = null;

  // --- DATE PARSING ---

  // DD/MM/YY or DD/MM/YYYY
  const slashDateMatch = lower.match(/\b(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})\b/);
  // Spanish: "28 de abril"
  const esFullMatch = lower.match(/(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)/);
  // Spanish day + number: "lunes 18"
  const esDayOrdinal = lower.match(/\b(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\s+(\d{1,2})/);
  // English named month
  const namedMonthMatch = lower.match(/(\d{1,2})\s+(jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*)|(jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*)\s+(\d{1,2})/i);
  // English ordinal: "the 18th"
  const ordinalMatch = lower.match(/(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)/);
  // Spanish day name only
  const dayNameEsMatch = lower.match(/\b(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b/);
  // English day name
  const dayNameEnMatch = lower.match(/\b(next\s+)?(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/);

  if (slashDateMatch) {
    const day = parseInt(slashDateMatch[1]);
    const month = parseInt(slashDateMatch[2]);
    let year = parseInt(slashDateMatch[3]);
    if (year < 100) year += 2000;
    date = new Date(year, month - 1, day);
  } else if (esFullMatch) {
    const day = parseInt(esFullMatch[1]);
    const month = MONTH_MAP[esFullMatch[2].toLowerCase()] || (today.getMonth() + 1);
    const year = (month < today.getMonth() + 1) ? today.getFullYear() + 1 : today.getFullYear();
    date = new Date(year, month - 1, day);
  } else if (esDayOrdinal) {
    const day = parseInt(esDayOrdinal[2]);
    const month = today.getMonth() + 1;
    const year = day < today.getDate() ? today.getFullYear() + 1 : today.getFullYear();
    date = new Date(year, month - 1, day);
  } else if (namedMonthMatch) {
    const day = parseInt(namedMonthMatch[1] || namedMonthMatch[4]);
    const monthStr = (namedMonthMatch[2] || namedMonthMatch[3] || "").toLowerCase().slice(0,3);
    const month = MONTH_MAP[monthStr] || (today.getMonth() + 1);
    date = new Date(today.getFullYear(), month - 1, day);
  } else if (ordinalMatch) {
    const day = parseInt(ordinalMatch[1]);
    if (day >= 1 && day <= 31) {
      const month = today.getMonth() + 1;
      const year = day < today.getDate() ? today.getFullYear() + 1 : today.getFullYear();
      date = new Date(year, month - 1, day);
    }
  } else if (dayNameEsMatch) {
    const targetDay = DAY_ES_TO_INDEX[dayNameEsMatch[1]] ?? -1;
    if (targetDay >= 0) {
      const d = new Date(today);
      let diff = targetDay - d.getDay();
      if (diff <= 0) diff += 7;
      d.setDate(d.getDate() + diff);
      date = d;
    }
  } else if (dayNameEnMatch) {
    const targetDay = DAY_NAMES_EN.indexOf(dayNameEnMatch[2]);
    const d = new Date(today);
    let diff = targetDay - d.getDay();
    if (diff <= 0) diff += 7;
    d.setDate(d.getDate() + diff);
    date = d;
  }

  if (!date) date = today;

  // --- TIME PARSING ---
  // 24h with hs: "19:15hs" or "19:15 hs"
  const militaryHsMatch = lower.match(/\b(\d{1,2}):(\d{2})\s*hs\.?\b/);
  // 24h plain: "19:15"
  const militaryMatch = lower.match(/\b(\d{1,2}):(\d{2})\b/);
  // 12h: "2pm", "2:30pm"
  const ampmMatch = lower.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/);

  if (militaryHsMatch) {
    time = `${String(parseInt(militaryHsMatch[1])).padStart(2,"0")}:${militaryHsMatch[2]}`;
  } else if (ampmMatch) {
    let h = parseInt(ampmMatch[1]);
    const m = parseInt(ampmMatch[2] || "0");
    if (ampmMatch[3] === "pm" && h !== 12) h += 12;
    if (ampmMatch[3] === "am" && h === 12) h = 0;
    time = `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
  } else if (militaryMatch) {
    const h = parseInt(militaryMatch[1]);
    if (h >= 0 && h <= 23) {
      time = `${String(h).padStart(2,"0")}:${militaryMatch[2]}`;
    }
  }

  // --- TITLE & LOCATION ---
  // Strategy: look for location keyword "en clinica X" pattern
  let title = "";
  let location = null;

  // Try to find "en [place]" pattern
  const enLocationMatch = text.match(/\ben\s+([^,\-]+?)(?:\s*[,\-]|$)/i);
  // Try to find "at [place]" pattern  
  const atLocationMatch = text.match(/\bat\s+([^,\-]+?)(?:\s*[,\-]|$)/i);

  if (enLocationMatch) {
    location = enLocationMatch[1].trim();
  } else if (atLocationMatch) {
    location = atLocationMatch[1].trim();
  }

  // Build title: take text before date/time/location markers
  let cleaned = text
    .replace(/\b(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b/gi, "")
    .replace(/\b(next\s+)?(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi, "")
    .replace(/\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}/g, "")
    .replace(/\d{1,2}\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)/gi, "")
    .replace(/(?:the\s+)?\d{1,2}(?:st|nd|rd|th)(?:\s+(?:of\s+)?\w+)?/gi, "")
    .replace(/\b(jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*)\s+\d{1,2}\b/gi, "")
    .replace(/\d{1,2}:\d{2}\s*hs\.?/gi, "")
    .replace(/\d{1,2}(?::\d{2})?\s*(?:am|pm)/gi, "")
    .replace(/\ben\s+[^,\-]+/gi, "")  // remove "en [location]"
    .replace(/\bat\s+[^,\-]+/gi, "")  // remove "at [location]"
    .replace(/\bel\b/gi, "")
    .replace(/\bde\b/gi, "")
    .replace(/[\-–]+/g, ",")
    .replace(/,+/g, ",").replace(/\s+/g, " ").trim()
    .replace(/^,|,$/g, "").trim();

  const parts = cleaned.split(",").map(p => p.trim()).filter(p => p.length > 1);

  if (location) {
    // Title is everything that's not the location
    title = parts[0] || text.split(/[,\-]/)[0].trim();
  } else if (parts.length > 1) {
    title = parts.slice(0, parts.length - 1).join(", ");
    location = parts[parts.length - 1];
  } else {
    title = parts[0] || text.trim();
  }

  title = title.charAt(0).toUpperCase() + title.slice(1);
  if (location) location = location.charAt(0).toUpperCase() + location.slice(1);

  return {
    title: title || "New Event",
    date: `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`,
    time,
    location,
  };
}

function formatDisplayDate(isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const days = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  return `${days[date.getDay()]}, ${MONTHS[m-1]} ${d}, ${y}`;
}

function formatTime(t) {
  if (!t) return "No time specified";
  const [h, m] = t.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2,"0")} ${ampm}`;
}

function buildCalendarURL(parsed) {
  const [y, mo, d] = parsed.date.split("-").map(Number);
  let startStr, endStr;
  if (parsed.time) {
    const [h, m] = parsed.time.split(":").map(Number);
    const start = new Date(y, mo - 1, d, h, m);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const fmt = dt => dt.toISOString().replace(/[-:]/g,"").replace(".000","");
    startStr = fmt(start); endStr = fmt(end);
  } else {
    startStr = `${y}${String(mo).padStart(2,"0")}${String(d).padStart(2,"0")}`;
    endStr = startStr;
  }
  const params = new URLSearchParams({
    action: "TEMPLATE", text: parsed.title,
    dates: `${startStr}/${endStr}`,
    ...(parsed.location && { location: parsed.location }),
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

const gold = "linear-gradient(135deg, #c8a96e, #e8c98e)";

export default function App() {
  const [input, setInput] = useState("");
  const [status, setStatus] = useState("idle");
  const [parsed, setParsed] = useState(null);

  function handleParse() {
    if (!input.trim()) return;
    setParsed(parseEvent(input));
    setStatus("preview");
  }

  function handleReset() {
    setInput(""); setParsed(null); setStatus("idle");
  }

  return (
    <div style={{ minHeight:"100vh", background:"#0a0a0f", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"'Georgia','Times New Roman',serif", padding:"24px" }}>
      <div style={{ width:"100%", maxWidth:"480px" }}>
        <div style={{ marginBottom:"40px", textAlign:"center" }}>
          <div style={{ display:"inline-block", background:gold, borderRadius:"16px", padding:"12px 16px", marginBottom:"20px", fontSize:"28px" }}>📅</div>
          <h1 style={{ color:"#f0e6d0", fontSize:"26px", fontWeight:"normal", margin:"0 0 8px 0" }}>Quick Add Event</h1>
          <p style={{ color:"#8a7a65", fontSize:"14px", margin:0 }}>Describe your event in plain language</p>
        </div>

        {status === "idle" && (
          <div style={{ background:"#14141e", border:"1px solid #2a2a3a", borderRadius:"20px", padding:"28px", boxShadow:"0 20px 60px rgba(0,0,0,0.5)" }}>
            <p style={{ color:"#6a6a7a", fontSize:"12px", textTransform:"uppercase", letterSpacing:"1.5px", margin:"0 0 12px 0" }}>Event description</p>
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key==="Enter"&&!e.shiftKey){e.preventDefault();handleParse();}}}
              placeholder="CONSULTA 28/04/26 - 19:15hs. en Clinica Setiembre"
              style={{ width:"100%", minHeight:"100px", background:"#0a0a0f", border:"1px solid #2a2a3a", borderRadius:"12px", padding:"14px", color:"#f0e6d0", fontSize:"16px", fontFamily:"inherit", resize:"vertical", outline:"none", lineHeight:"1.6", boxSizing:"border-box" }}
              autoFocus
            />
            <button onClick={handleParse} disabled={!input.trim()} style={{ marginTop:"16px", width:"100%", padding:"14px", background:input.trim()?gold:"#2a2a3a", color:input.trim()?"#0a0a0f":"#4a4a5a", border:"none", borderRadius:"12px", fontSize:"15px", fontFamily:"inherit", fontWeight:"bold", cursor:input.trim()?"pointer":"not-allowed" }}>
              Parse Event →
            </button>
          </div>
        )}

        {status === "preview" && parsed && (
          <div style={{ background:"#14141e", border:"1px solid #2a2a3a", borderRadius:"20px", padding:"28px", boxShadow:"0 20px 60px rgba(0,0,0,0.5)" }}>
            <p style={{ color:"#6a6a7a", fontSize:"12px", textTransform:"uppercase", letterSpacing:"1.5px", margin:"0 0 20px 0" }}>Confirm event</p>
            <div style={{ background:"linear-gradient(135deg,rgba(200,169,110,0.15),rgba(232,201,142,0.05))", border:"1px solid rgba(200,169,110,0.3)", borderRadius:"12px", padding:"16px", marginBottom:"12px" }}>
              <p style={{ color:"#8a7a65", fontSize:"11px", margin:"0 0 4px 0", textTransform:"uppercase", letterSpacing:"1px" }}>Title</p>
              <p style={{ color:"#f0e6d0", fontSize:"18px", margin:0, fontWeight:"bold" }}>{parsed.title}</p>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"12px", marginBottom:"12px" }}>
              <div style={{ background:"#0a0a0f", border:"1px solid #2a2a3a", borderRadius:"12px", padding:"14px" }}>
                <p style={{ color:"#8a7a65", fontSize:"11px", margin:"0 0 4px 0", textTransform:"uppercase", letterSpacing:"1px" }}>📅 Date</p>
                <p style={{ color:"#f0e6d0", fontSize:"13px", margin:0 }}>{formatDisplayDate(parsed.date)}</p>
              </div>
              <div style={{ background:"#0a0a0f", border:"1px solid #2a2a3a", borderRadius:"12px", padding:"14px" }}>
                <p style={{ color:"#8a7a65", fontSize:"11px", margin:"0 0 4px 0", textTransform:"uppercase", letterSpacing:"1px" }}>🕐 Time</p>
                <p style={{ color:"#f0e6d0", fontSize:"13px", margin:0 }}>{formatTime(parsed.time)}</p>
              </div>
            </div>
            {parsed.location && (
              <div style={{ background:"#0a0a0f", border:"1px solid #2a2a3a", borderRadius:"12px", padding:"14px", marginBottom:"12px" }}>
                <p style={{ color:"#8a7a65", fontSize:"11px", margin:"0 0 4px 0", textTransform:"uppercase", letterSpacing:"1px" }}>📍 Location</p>
                <p style={{ color:"#f0e6d0", fontSize:"14px", margin:0 }}>{parsed.location}</p>
              </div>
            )}
            <div style={{ display:"flex", gap:"10px", marginTop:"20px" }}>
              <button onClick={handleReset} style={{ flex:1, padding:"13px", background:"transparent", color:"#8a7a65", border:"1px solid #2a2a3a", borderRadius:"12px", fontSize:"14px", fontFamily:"inherit", cursor:"pointer" }}>← Edit</button>
              <a href={buildCalendarURL(parsed)} target="_blank" rel="noopener noreferrer" style={{ flex:2, padding:"13px", background:gold, color:"#0a0a0f", border:"none", borderRadius:"12px", fontSize:"14px", fontFamily:"inherit", fontWeight:"bold", cursor:"pointer", textDecoration:"none", textAlign:"center", display:"flex", alignItems:"center", justifyContent:"center" }}>
                Add to Google Calendar 📅
              </a>
            </div>
            <p style={{ color:"#4a4a5a", fontSize:"11px", textAlign:"center", marginTop:"12px", marginBottom:0 }}>Opens Google Calendar — tap Save to confirm</p>
          </div>
        )}
      </div>
    </div>
  );
}
