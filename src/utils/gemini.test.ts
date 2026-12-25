import { describe, expect, it } from "vitest";
import { parseGeminiJson } from "./gemini";

describe("parseGeminiJson", () => {
  it("parses a courses object and normalizes times/days", () => {
    const json = JSON.stringify({
      slotMinutes: 30,
      courses: [
        {
          title: "Calculus",
          code: "MATH101",
          day: "MON",
          startTime: "7:30",
          endTime: "9:00",
        },
      ],
      breaks: [{ label: "RECESS", startTime: "09:20", endTime: "09:40" }],
    });
    const result = parseGeminiJson(json);
    expect(result.slotMinutes).toBe(30);
    expect(result.courses).toHaveLength(1);
    expect(result.courses[0].startTime).toBe("07:30");
    expect(result.courses[0].day).toBe("MON");
    expect(result.breaks).toHaveLength(1);
    expect(result.breaks[0].label).toBe("RECESS");
  });

  it("strips markdown code fences around the JSON", () => {
    const fenced = "```json\n" +
      JSON.stringify({ courses: [{ title: "A", day: "TUE", startTime: "08:00", endTime: "09:00" }] }) +
      "\n```";
    const result = parseGeminiJson(fenced);
    expect(result.courses).toHaveLength(1);
  });

  it("accepts a bare array of courses", () => {
    const arr = JSON.stringify([
      { title: "A", day: "WED", startTime: "08:00", endTime: "09:00" },
    ]);
    expect(parseGeminiJson(arr).courses).toHaveLength(1);
  });

  it("expands multi-day tokens into one entry per day", () => {
    const json = JSON.stringify({
      courses: [
        { title: "Lab", day: "MWF", startTime: "10:00", endTime: "11:00" },
      ],
    });
    expect(parseGeminiJson(json).courses).toHaveLength(3);
  });

  it("skips invalid entries and dedupes exact repeats", () => {
    const json = JSON.stringify({
      courses: [
        { title: "Good", day: "MON", startTime: "08:00", endTime: "09:00" },
        { title: "Good", day: "MON", startTime: "08:00", endTime: "09:00" },
        { title: "Bad", day: "MON", startTime: "09:00", endTime: "08:00" },
        { title: "", day: "MON", startTime: "08:00", endTime: "09:00" },
      ],
    });
    expect(parseGeminiJson(json).courses).toHaveLength(1);
  });

  it("throws on non-JSON input", () => {
    expect(() => parseGeminiJson("not json at all")).toThrow();
  });

  it("throws when there are no valid courses", () => {
    expect(() => parseGeminiJson(JSON.stringify({ courses: [] }))).toThrow();
  });

  it("reads JSON wrapped in prose, fences, and trailing commas", () => {
    const text = `Here is the JSON:
\`\`\`json
{
  "slotMinutes": "20",
  "courses": [
    {
      "title": "Algebra",
      "days": ["Monday", "Wednesday"],
      "startTime": "7:30 AM",
      "endTime": "9am",
    },
  ],
}
\`\`\`
Hope that helps!`;
    const result = parseGeminiJson(text);
    expect(result.slotMinutes).toBe(20);
    expect(result.courses).toHaveLength(2);
    expect(result.courses[0].startTime).toBe("07:30");
    expect(result.courses[0].endTime).toBe("09:00");
    expect(result.courses.map((c) => c.day)).toEqual(["MON", "WED"]);
  });

  it("coerces field variants and does not read TBA as Tuesday", () => {
    const json = JSON.stringify({
      data: {
        slot_minutes: 30,
        classes: [
          { name: "Physics", room: "Rm 2", day: "TBA", start: "10:00", end: "11:00" },
          { title: "Chemistry", code: 101, day: "M/W/F", startTime: "730", endTime: "0900" },
        ],
      },
    });
    const result = parseGeminiJson(json);
    expect(result.courses).toHaveLength(3);
    expect(result.courses.every((c) => c.title === "Chemistry")).toBe(true);
    expect(result.courses[0].code).toBe("101");
    expect(result.courses[0].startTime).toBe("07:30");
    expect(result.courses.map((c) => c.day)).toEqual(["MON", "WED", "FRI"]);
  });

  it("repairs raw newlines inside JSON strings", () => {
    const text = '{"courses":[{"title":"Intro\nMath","day":"MON","startTime":"08:00","endTime":"09:00"}]}';
    expect(parseGeminiJson(text).courses[0].title).toBe("Intro\nMath");
  });
});
