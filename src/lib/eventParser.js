export const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

const MONTH_MAP = {
  jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12,
  january:1,february:2,march:3,april:4,june:6,july:7,august:8,september:9,october:10,november:11,december:12,
  enero:1,febrero:2,marzo:3,abril:4,mayo:5,junio:6,julio:7,agosto:8,septiembre:9,octubre:10,noviembre:11,diciembre:12
};
const DAY_NAMES_EN = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"];
const DAY_ES_TO_INDEX = { domingo:0,lunes:1,martes:2,"miércoles":3,miercoles:3,jueves:4,viernes:5,"sábado":6,sabado:6 };
const MONTH_NAME_RE = "jan\\w*|feb\\w*|mar\\w*|apr\\w*|may|jun\\w*|jul\\w*|aug\\w*|sep\\w*|oct\\w*|nov\\w*|dec\\w*";
const DAY_ES_RE = "lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo";
const DAY_EN_RE = "monday|tuesday|wednesday|thursday|friday|saturday|sunday";

function stripTime(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// If the resolved date already happened this year, assume next year's occurrence.
function rollToFutureIfPast(date, today) {
  if (stripTime(date) < stripTime(today)) {
    return new Date(date.getFullYear() + 1, date.getMonth(), date.getDate());
  }
  return date;
}

// Removes every date/time/relative-day phrase we recognize, leaving title + location behind.
// "at"/"on" bundled with a time or date ("at 10am", "on the 18th") are stripped together so a
// dangling connector word doesn't get mistaken for the start of a location phrase afterward.
function stripDateTimePhrases(text) {
  return text
    .replace(/\d{1,2}[/-]\d{1,2}[/-]\d{2,4}/g, "")
    .replace(/\d{1,2}\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)/gi, "")
    .replace(new RegExp(`\\b(?:the\\s+)?\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:${MONTH_NAME_RE})\\b`, "gi"), "")
    .replace(new RegExp(`\\b(?:${MONTH_NAME_RE})\\s+\\d{1,2}(?:st|nd|rd|th)?\\b`, "gi"), "")
    .replace(/\b(?:on\s+)?(?:the\s+)?\d{1,2}(?:st|nd|rd|th)\b/gi, "")
    .replace(new RegExp(`\\b(?:${DAY_ES_RE})\\s+\\d{1,2}\\b`, "gi"), "")
    .replace(new RegExp(`\\b(?:${DAY_EN_RE})\\s+\\d{1,2}\\b`, "gi"), "")
    .replace(new RegExp(`\\b(${DAY_ES_RE})\\b`, "gi"), "")
    .replace(new RegExp(`\\b(next\\s+)?(${DAY_EN_RE})\\b`, "gi"), "")
    .replace(/\b(tomorrow|ma[ñn]ana|today|hoy)\b/gi, "")
    .replace(/\bat\s+\d{1,2}:\d{2}\s*hs\.?/gi, "")
    .replace(/\bat\s+\d{1,2}\s*hs\.?/gi, "")
    .replace(/\bat\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/gi, "")
    .replace(/\bat\s+\d{1,2}:\d{2}\b/gi, "")
    .replace(/\d{1,2}:\d{2}\s*hs\.?/gi, "")
    .replace(/\b\d{1,2}\s*hs\.?/gi, "")
    .replace(/\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/gi, "")
    .replace(/\d{1,2}:\d{2}\b/g, "")
    .replace(/\b(a\s+la|a\s+las)\b/gi, "");
}

function stripLeadingArticle(str) {
  return str.replace(/^(el|la|los|las|the)\s+/i, "");
}

export function parseEvent(text, referenceDate = new Date()) {
  const lower = text.toLowerCase();
  const today = referenceDate;
  let date = null;
  let time = null;

  // --- DATE PARSING ---

  // DD/MM/YY(YY), falling back to MM/DD when the second field can't be a month
  const slashDateMatch = lower.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})\b/);
  // Spanish: "28 de abril"
  const esFullMatch = lower.match(/(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)/);
  // Spanish day + number: "lunes 18"
  const esDayOrdinal = lower.match(new RegExp(`\\b(${DAY_ES_RE})\\s+(\\d{1,2})`));
  // English named month, either order, with optional ordinal suffix / "of": "3rd of April", "April 3rd", "3 April"
  const namedMonthMatch = lower.match(new RegExp(
    `(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTH_NAME_RE})|(${MONTH_NAME_RE})\\s+(\\d{1,2})(?:st|nd|rd|th)?`, "i"
  ));
  const tomorrowMatch = /\b(tomorrow|ma[ñn]ana)\b/.test(lower);
  const todayMatch = /\b(today|hoy)\b/.test(lower);
  // English ordinal: "the 18th"
  const ordinalMatch = lower.match(/(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)\b/);
  // Spanish day name only
  const dayNameEsMatch = lower.match(new RegExp(`\\b(${DAY_ES_RE})\\b`));
  // English day name
  const dayNameEnMatch = lower.match(new RegExp(`\\b(next\\s+)?(${DAY_EN_RE})\\b`));

  if (slashDateMatch) {
    let day = parseInt(slashDateMatch[1]);
    let month = parseInt(slashDateMatch[2]);
    let year = parseInt(slashDateMatch[3]);
    if (year < 100) year += 2000;
    // Not a valid DD/MM (month > 12) but valid as MM/DD (US-style) — swap.
    if (month > 12 && day <= 12) { [day, month] = [month, day]; }
    date = new Date(year, month - 1, day);
  } else if (esFullMatch) {
    const day = parseInt(esFullMatch[1]);
    const month = MONTH_MAP[esFullMatch[2].toLowerCase()] || (today.getMonth() + 1);
    date = rollToFutureIfPast(new Date(today.getFullYear(), month - 1, day), today);
  } else if (namedMonthMatch) {
    const day = parseInt(namedMonthMatch[1] || namedMonthMatch[4]);
    const monthStr = (namedMonthMatch[2] || namedMonthMatch[3] || "").toLowerCase().slice(0,3);
    const month = MONTH_MAP[monthStr] || (today.getMonth() + 1);
    date = rollToFutureIfPast(new Date(today.getFullYear(), month - 1, day), today);
  } else if (tomorrowMatch) {
    const d = new Date(today);
    d.setDate(d.getDate() + 1);
    date = d;
  } else if (todayMatch) {
    date = new Date(today);
  } else if (esDayOrdinal) {
    const day = parseInt(esDayOrdinal[2]);
    const month = today.getMonth() + 1;
    const year = day < today.getDate() ? today.getFullYear() + 1 : today.getFullYear();
    date = new Date(year, month - 1, day);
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
  // 12h: "2pm", "2:30pm"
  const ampmMatch = lower.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  // 24h plain: "19:15"
  const militaryMatch = lower.match(/\b(\d{1,2}):(\d{2})\b/);
  // Spanish hour-only + hs: "15hs", "a las 15 hs"
  const hsOnlyMatch = lower.match(/\b(\d{1,2})\s*hs\.?\b/);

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
  } else if (hsOnlyMatch) {
    const h = parseInt(hsOnlyMatch[1]);
    if (h >= 0 && h <= 23) {
      time = `${String(h).padStart(2,"0")}:00`;
    }
  }

  // --- TITLE & LOCATION ---
  // Strip recognized date/time phrases first so location detection isn't
  // fooled by trailing "tomorrow at 10am"-style text after "en"/"at".
  const dateTimeStripped = stripDateTimePhrases(text);

  let location = null;
  const enLocationMatch = dateTimeStripped.match(/\ben\s+([^,-]+?)(?:\s*[,-]|$)/i);
  const atLocationMatch = dateTimeStripped.match(/\bat\s+([^,-]+?)(?:\s*[,-]|$)/i);

  let cleaned = dateTimeStripped;
  if (enLocationMatch && stripLeadingArticle(enLocationMatch[1].trim())) {
    location = stripLeadingArticle(enLocationMatch[1].trim());
    cleaned = cleaned.replace(/\ben\s+[^,-]+/i, "");
  } else if (atLocationMatch && stripLeadingArticle(atLocationMatch[1].trim())) {
    location = stripLeadingArticle(atLocationMatch[1].trim());
    cleaned = cleaned.replace(/\bat\s+[^,-]+/i, "");
  }

  cleaned = cleaned
    .replace(/\bel\b/gi, "")
    .replace(/\bde\b/gi, "")
    .replace(/[-–]+/g, ",")
    .replace(/,+/g, ",").replace(/\s+/g, " ").trim()
    .replace(/^,|,$/g, "").trim();

  const parts = cleaned.split(",").map(p => p.trim()).filter(p => p.length > 1);

  let title;
  if (location) {
    title = parts[0] || text.split(/[,-]/)[0].trim();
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

export function formatDisplayDate(isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const days = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  return `${days[date.getDay()]}, ${MONTHS[m-1]} ${d}, ${y}`;
}

export function formatTime(t) {
  if (!t) return "No time specified";
  const [h, m] = t.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2,"0")} ${ampm}`;
}

export function buildCalendarURL(parsed) {
  const [y, mo, d] = parsed.date.split("-").map(Number);
  let startStr, endStr;
  if (parsed.time) {
    const [h, m] = parsed.time.split(":").map(Number);
    const start = new Date(y, mo - 1, d, h, m);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const fmt = dt => dt.toISOString().replace(/[-:]/g,"").replace(".000","");
    startStr = fmt(start); endStr = fmt(end);
  } else {
    // All-day events use an exclusive end date (start + 1 day) per Google Calendar's convention.
    const start = new Date(y, mo - 1, d);
    const end = new Date(y, mo - 1, d + 1);
    const fmt = dt => `${dt.getFullYear()}${String(dt.getMonth()+1).padStart(2,"0")}${String(dt.getDate()).padStart(2,"0")}`;
    startStr = fmt(start); endStr = fmt(end);
  }
  const params = new URLSearchParams({
    action: "TEMPLATE", text: parsed.title,
    dates: `${startStr}/${endStr}`,
    ...(parsed.location && { location: parsed.location }),
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}
