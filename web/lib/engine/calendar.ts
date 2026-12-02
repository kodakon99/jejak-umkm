// Plan dates as an iCalendar (.ics) file the owner opens in any phone or desktop calendar.
// All-day events with a reminder the morning before. Built here, nothing sent anywhere.

export type CalEvent = { uid: string; date: string; title: string; description: string };

const ymd = (iso: string) => iso.slice(0, 10).replace(/-/g, "");
const nextDay = (iso: string) => new Date(Date.parse(iso.slice(0, 10) + "T00:00:00Z") + 864e5).toISOString();
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

// RFC 5545: lines over 75 bytes continue on the next line after a space. Counted in UTF-8 bytes
// so "Rp" amounts and dashes never get cut mid-character.
function fold(line: string): string {
  const out: string[] = [];
  let cur = "", bytes = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (bytes + n > (out.length ? 74 : 75)) { out.push(cur); cur = ""; bytes = 0; }
    cur += ch; bytes += n;
  }
  return [...out, cur].join("\r\n ");
}

export function toIcs(events: CalEvent[], stamp: string): string {
  const now = stamp.replace(/[-:]/g, "").slice(0, 15) + "Z"; // 20261123T125000Z
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Jejak//Rencana KUR//ID", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const e of events) {
    lines.push(
      "BEGIN:VEVENT",
      // Same uid every download, so importing a newer plan updates the event instead of duplicating it.
      `UID:${e.uid}@jejak`, `DTSTAMP:${now}`,
      `DTSTART;VALUE=DATE:${ymd(e.date)}`, `DTEND;VALUE=DATE:${ymd(nextDay(e.date))}`,
      `SUMMARY:${esc(e.title)}`, `DESCRIPTION:${esc(e.description)}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(e.title)}`, "TRIGGER:-PT15H", "END:VALARM", // 09:00 the day before
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
