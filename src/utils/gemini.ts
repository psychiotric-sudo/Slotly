import type { CourseEntry, ScheduleBreak, SlotMinutes, WeekDay } from "../types";
import { detectSlotMinutes } from "./time";
import { newId } from "./id";

export const GEMINI_PROMPT = `You are converting a class schedule into JSON for the Slotly timetable app.

Look at the schedule in the image/text and extract every class meeting. Output your answer as a markdown code block tagged \`json\` containing ONLY valid JSON — no extra text, no explanations — in this exact shape:

{
  "slotMinutes": 30,
  "courses": [
    {
      "title": "Full course title",
      "code": "Course code if SHOWN clearly, otherwise empty string. Do NOT invent codes.",
      "instructor": "Instructor name if shown, otherwise empty string",
      "room": "Room or building if shown, otherwise empty string",
      "day": "MON|TUE|WED|THU|FRI|SAT|SUN",
      "startTime": "HH:MM",
      "endTime": "HH:MM"
    }
  ],
  "breaks": [
    {
      "label": "RECESS",
      "startTime": "09:20",
      "endTime": "09:40"
    }
  ]
}

Rules:
- Use 24-hour times, e.g. "07:30" for 7:30 AM and "13:00" for 1:00 PM.
- If a class meets on multiple days (e.g. "TTh", "MWF", "Mon & Wed", "Tue/Thu"), output ONE object per day, each with the SAME title and code.
- "day" must be exactly one of: MON, TUE, WED, THU, FRI, SAT, SUN.
- If the schedule is a photo, read the times and days exactly as printed on it.
- Include every class. Do not invent or skip any.
- Only set "code" when a code is actually printed on the schedule. If there is no course code, leave it as an empty string — never copy the title into the code.
- Detect the grid granularity of the schedule from how the printed time periods are spaced and set "slotMinutes" to the smallest consistent block of minutes used — typically 15, 20, 30, or 60 (use any value the schedule actually follows, e.g. 45 or 90 if the periods are that long). When unsure, use 30.
- Look for merged/full-width rows that span the whole week (like RECESS, LUNCH BREAK, or any named free-time period). Output each one in the "breaks" array with its label and the printed times. Also, whenever two classes are separated by a long empty gap (roughly an hour or more) with no class in it, add a single "breaks" entry for that whole gap labeled "LUNCH BREAK" (or its printed label) instead of listing every small empty time. If there are none, output "breaks": [].
- Put the JSON inside a markdown code block like \`\`\`json ... \`\`\`. The JSON must be valid — it will be parsed programmatically.`;

const DAY_ALIASES: Record<string, WeekDay> = {
  MON: "MON", MONDAY: "MON", M: "MON",
  TUE: "TUE", TUES: "TUE", TUESDAY: "TUE", TU: "TUE", T: "TUE",
  WED: "WED", WEDS: "WED", WEDNESDAY: "WED", W: "WED", WEDNES: "WED",
  THU: "THU", TH: "THU", THUR: "THU", THURS: "THU", THURSDAY: "THU",
  FRI: "FRI", FRIDAY: "FRI", F: "FRI",
  SAT: "SAT", SATURDAY: "SAT", SA: "SAT",
  SUN: "SUN", SUNDAY: "SUN", SU: "SUN",
};

const COMPACT_DAY_LETTERS: Record<string, WeekDay> = {
  M: "MON",
  T: "TUE",
  W: "WED",
  F: "FRI",
};

/** Parses a compact token such as "MWF" or "TTH". Returns [] if any letter is unknown. */
function expandCompactDayToken(token: string): WeekDay[] {
  const days: WeekDay[] = [];
  let i = 0;
  while (i < token.length) {
    const two = token.slice(i, i + 2);
    if (two === "TH") {
      days.push("THU");
      i += 2;
    } else if (two === "TU") {
      days.push("TUE");
      i += 2;
    } else if (two === "SA") {
      days.push("SAT");
      i += 2;
    } else if (two === "SU") {
      days.push("SUN");
      i += 2;
    } else {
      const day = COMPACT_DAY_LETTERS[token[i]];
      if (!day) return [];
      days.push(day);
      i += 1;
    }
  }
  return days;
}

function expandDays(raw: string): WeekDay[] {
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/\./g, "")
    .replace(/\s+/g, " ");
  if (!cleaned) return [];

  if (DAY_ALIASES[cleaned]) return [DAY_ALIASES[cleaned]];

  const expanded: WeekDay[] = [];
  const add = (days: WeekDay[]) => {
    for (const day of days) {
      if (!expanded.includes(day)) expanded.push(day);
    }
  };

  // Split on any separator ("Mon/Wed", "Tue, Thu", "M W F", …).
  for (const token of cleaned.split(/[^A-Z]+/).filter(Boolean)) {
    if (DAY_ALIASES[token]) add([DAY_ALIASES[token]]);
    else add(expandCompactDayToken(token));
  }
  return expanded;
}

/** Safe string coercion for values Gemini may return as numbers/arrays/null. */
function asText(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function normalizeTime(raw: unknown): string | null {
  const text = asText(raw).toUpperCase().replace(/[.\uFF0E]/g, ":");
  if (!text) return null;

  let hour: number;
  let minute: number;
  let period: string | undefined;

  const colonMatch = text.match(/^(\d{1,2})(?::(\d{1,2}))?(?::\d{2})?\s*(AM|PM)?$/);
  if (colonMatch) {
    hour = Number(colonMatch[1]);
    minute = colonMatch[2] === undefined ? 0 : Number(colonMatch[2]);
    period = colonMatch[3];
  } else {
    const compactMatch = text.match(/^(\d{3,4})\s*(AM|PM)?$/);
    if (!compactMatch) return null;
    const digits = compactMatch[1];
    hour = Number(digits.slice(0, -2));
    minute = Number(digits.slice(-2));
    period = compactMatch[2];
  }

  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return null;
  if (minute > 59) return null;
  if (period === "PM" && hour < 12) hour += 12;
  if (period === "AM" && hour === 12) hour = 0;
  if (hour > 23) return null;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/** Extracts and parses JSON even when Gemini wraps it in prose or code fences. */
export function parseLooseJson(text: string): unknown {
  const clean = text
    .replace(/^\uFEFF/, "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim();

  const candidates: string[] = [clean];

  // fenced blocks: ```json ... ``` or ``` ... ```
  const fenceRe = /```[a-zA-Z0-9_-]*[ \t]*\r?\n?([\s\S]*?)```/g;
  let fence: RegExpExecArray | null;
  while ((fence = fenceRe.exec(clean)) !== null) {
    const body = fence[1].trim();
    if (body) candidates.push(body);
  }

  // outermost balanced object/array found anywhere in the text
  for (const open of ["{", "["]) {
    let start = clean.indexOf(open);
    while (start !== -1) {
      const end = findMatchingBracket(clean, start);
      if (end !== -1) candidates.push(clean.slice(start, end + 1));
      start = clean.indexOf(open, start + 1);
    }
  }

  const seen = new Set<string>();
  for (const candidate of candidates) {
    const variants = [
      candidate,
      removeTrailingCommas(candidate),
      removeTrailingCommas(escapeControlCharsInStrings(candidate)),
    ];
    if (!candidate.includes('"') && /[“”]/.test(candidate)) {
      const straight = candidate.replace(/[“”]/g, '"');
      variants.push(straight, removeTrailingCommas(straight));
    }
    for (const variant of variants) {
      if (seen.has(variant)) continue;
      seen.add(variant);
      try {
        return JSON.parse(variant);
      } catch {
        // try the next repair/candidate
      }
    }
  }

  throw new Error("That doesn't look like valid JSON. Copy the exact JSON Gemini returned.");
}

/** Finds the matching close bracket for `start`, ignoring brackets inside strings. */
function findMatchingBracket(text: string, start: number): number {
  const opener = text[start];
  const closer = opener === "{" ? "}" : "]";
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === opener) depth += 1;
    else if (ch === closer) {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function removeTrailingCommas(text: string): string {
  let out = "";
  let inString = false;
  let escaped = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      out += ch;
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
      continue;
    }
    if (ch === ",") {
      let j = i + 1;
      while (j < text.length && /\s/.test(text[j])) j += 1;
      if (text[j] === "}" || text[j] === "]") continue;
    }
    out += ch;
  }
  return out;
}

function escapeControlCharsInStrings(text: string): string {
  let out = "";
  let inString = false;
  let escaped = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (!inString) {
      if (ch === '"') inString = true;
      out += ch;
      continue;
    }
    if (escaped) {
      escaped = false;
      out += ch;
      continue;
    }
    if (ch === "\\") {
      escaped = true;
      out += ch;
    } else if (ch === '"') {
      inString = false;
      out += ch;
    } else if (ch === "\n") out += "\\n";
    else if (ch === "\r") out += "\\r";
    else if (ch === "\t") out += "\\t";
    else out += ch;
  }
  return out;
}

interface RawCourse {
  title?: unknown;
  name?: unknown;
  subject?: unknown;
  code?: unknown;
  courseCode?: unknown;
  instructor?: unknown;
  room?: unknown;
  day?: unknown;
  days?: unknown;
  startTime?: unknown;
  start?: unknown;
  endTime?: unknown;
  end?: unknown;
}

interface RawBreak {
  label?: unknown;
  name?: unknown;
  startTime?: unknown;
  start?: unknown;
  endTime?: unknown;
  end?: unknown;
}

export interface GeminiParseResult {
  slotMinutes: SlotMinutes;
  courses: CourseEntry[];
  breaks: ScheduleBreak[];
}

function firstText(...values: unknown[]): string {
  for (const value of values) {
    const text = asText(value);
    if (text) return text;
  }
  return "";
}

/** Accepts a day string, an array of day strings, or a "days" alias. */
function parseDays(raw: RawCourse): WeekDay[] {
  const value = raw.day ?? raw.days;
  const sources = Array.isArray(value) ? value : [value];
  const days: WeekDay[] = [];
  for (const source of sources) {
    if (typeof source !== "string") continue;
    for (const day of expandDays(source)) {
      if (!days.includes(day)) days.push(day);
    }
  }
  return days;
}

function unwrapScheduleRoot(
  parsed: unknown
): { courses?: unknown; breaks?: unknown; slotMinutes?: unknown } | null {
  if (Array.isArray(parsed)) return { courses: parsed };
  if (!parsed || typeof parsed !== "object") return null;
  const obj = parsed as Record<string, unknown>;
  if (Array.isArray(obj.courses) || Array.isArray(obj.classes)) {
    return {
      courses: obj.courses ?? obj.classes,
      breaks: obj.breaks,
      slotMinutes: obj.slotMinutes ?? obj.slot_minutes,
    };
  }
  for (const key of ["schedule", "data", "result", "timetable", "output"]) {
    const inner = obj[key];
    if (inner && typeof inner === "object" && !Array.isArray(inner)) {
      const innerObj = inner as Record<string, unknown>;
      if (Array.isArray(innerObj.courses) || Array.isArray(innerObj.classes)) {
        return {
          courses: innerObj.courses ?? innerObj.classes,
          breaks: innerObj.breaks,
          slotMinutes: innerObj.slotMinutes ?? innerObj.slot_minutes,
        };
      }
    }
  }
  return { courses: obj.courses, breaks: obj.breaks, slotMinutes: obj.slotMinutes };
}

/** Parses Gemini output (object with `courses` array, or a bare array). */
export function parseGeminiJson(text: string): GeminiParseResult {
  const parsed = parseLooseJson(text);
  const root = unwrapScheduleRoot(parsed);
  const rawCourses: unknown[] = Array.isArray(root?.courses) ? root.courses : [];
  const rawBreaks: unknown[] = Array.isArray(root?.breaks) ? root.breaks : [];

  if (rawCourses.length === 0) {
    throw new Error("No courses found in that JSON. Make sure it contains a \"courses\" array.");
  }

  const now = Date.now();
  const entries: CourseEntry[] = [];
  let n = 0;
  const seen = new Set<string>();

  for (const item of rawCourses) {
    if (!item || typeof item !== "object") continue;
    const raw = item as RawCourse;
    const code = firstText(raw.code, raw.courseCode);
    const title = firstText(raw.title, raw.name, raw.subject) || code;
    const days = parseDays(raw);
    const start = normalizeTime(raw.startTime ?? raw.start);
    const end = normalizeTime(raw.endTime ?? raw.end);

    if (!title || days.length === 0 || !start || !end) continue;
    if (end <= start) continue;

    for (const day of days) {
      const key = `${title}|${day}|${start}|${end}`;
      if (seen.has(key)) continue;
      seen.add(key);
      n += 1;
      entries.push({
        id: newId(),
        title,
        code,
        instructor: firstText(raw.instructor),
        room: firstText(raw.room),
        day,
        startTime: start,
        endTime: end,
        colorHex: "#93C5FD",
        createdAt: now + n,
      });
    }
  }

  if (entries.length === 0) {
    throw new Error(
      "Could not read any valid classes. Check that each item has title, day (MON–SUN), and times."
    );
  }

  const breaks: ScheduleBreak[] = [];
  for (const item of rawBreaks) {
    if (!item || typeof item !== "object") continue;
    const raw = item as RawBreak;
    const label = firstText(raw.label, raw.name) || "Break";
    const start = normalizeTime(raw.startTime ?? raw.start);
    const end = normalizeTime(raw.endTime ?? raw.end);
    if (!start || !end || end <= start) continue;
    breaks.push({ id: newId(), label, startTime: start, endTime: end });
  }

  const rawSlot = root?.slotMinutes;
  const slotNumber =
    typeof rawSlot === "number"
      ? rawSlot
      : typeof rawSlot === "string" && rawSlot.trim() !== ""
        ? Number(rawSlot)
        : NaN;
  const parsedSlot: SlotMinutes | null =
    Number.isFinite(slotNumber) && slotNumber > 0 ? slotNumber : null;

  return { courses: entries, breaks, slotMinutes: parsedSlot ?? detectSlotMinutes(entries) };
}
