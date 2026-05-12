// Feature 4: iCal Channel Sync Engine
// Bi-directional iCal import/export for Airbnb and Booking.com

export interface ICalEventData {
  uid: string;
  summary: string;
  dtStart: string; // YYYY-MM-DD
  dtEnd: string;
  description?: string;
  isBlock?: boolean;
}

export interface SyncResult {
  imported: number;
  conflicts: ConflictInfo[];
  errors: string[];
}

export interface ConflictInfo {
  date: string;
  sourceA: string;
  sourceB: string;
  summary: string;
}

/**
 * Parse an iCal feed string into structured events
 */
function normalizeICalContent(icalString: string): string {
  return icalString
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\n[ \t]/g, "");
}

export function parseICal(icalString: string): ICalEventData[] {
  const events: ICalEventData[] = [];
  const normalized = normalizeICalContent(icalString);
  const eventBlocks = normalized.split("BEGIN:VEVENT");

  for (let i = 1; i < eventBlocks.length; i++) {
    const block = eventBlocks[i].split("END:VEVENT")[0];
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);

    const getValue = (key: string): string => {
      const line = lines.find((l) => l.startsWith(key + ":") || l.startsWith(key + ";"));
      if (!line) return "";
      const colonIdx = line.indexOf(":");
      return colonIdx >= 0 ? line.substring(colonIdx + 1).trim() : "";
    };

    const uid = getValue("UID");
    const summary = getValue("SUMMARY");
    const dtStart = formatICalDate(getValue("DTSTART"));
    const dtEnd = formatICalDate(getValue("DTEND"));

    if (uid && dtStart && dtEnd) {
      events.push({
        uid,
        summary: summary || "Prenotazione esterna",
        dtStart,
        dtEnd,
        description: getValue("DESCRIPTION"),
        isBlock: summary.toLowerCase().includes("not available") ||
                 summary.toLowerCase().includes("blocked") ||
                 summary.toLowerCase().includes("airbnb") ||
                 summary === "",
      });
    }
  }

  return events;
}

/**
 * Generate an iCal feed string from events
 */
export function generateICal(
  propertyName: string,
  events: ICalEventData[]
): string {
  const now = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  const vevents = events
    .map(
      (e) => `BEGIN:VEVENT
DTSTART;VALUE=DATE:${e.dtStart.replace(/-/g, "")}
DTEND;VALUE=DATE:${e.dtEnd.replace(/-/g, "")}
DTSTAMP:${now}
UID:${e.uid}
SUMMARY:${e.summary}
STATUS:CONFIRMED
END:VEVENT`
    )
    .join("\n");

  return `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Ospite Facile//Calendar//IT
CALSCALE:GREGORIAN
METHOD:PUBLISH
X-WR-CALNAME:${propertyName}
X-WR-TIMEZONE:Europe/Rome
${vevents}
END:VCALENDAR`;
}

/**
 * Detect conflicts between two sets of events
 */
export function detectConflicts(
  localEvents: ICalEventData[],
  externalEvents: ICalEventData[],
  sourceName: string
): ConflictInfo[] {
  const conflicts: ConflictInfo[] = [];

  for (const local of localEvents) {
    for (const external of externalEvents) {
      if (local.uid === external.uid) {
        continue;
      }

      if (datesOverlap(local.dtStart, local.dtEnd, external.dtStart, external.dtEnd)) {
        conflicts.push({
          date: `${local.dtStart} - ${local.dtEnd}`,
          sourceA: "Ospite Facile",
          sourceB: sourceName,
          summary: `Conflitto: "${local.summary}" vs "${external.summary}"`,
        });
      }
    }
  }

  return conflicts;
}

function datesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const startATime = new Date(`${startA}T00:00:00Z`).getTime();
  const endATime = new Date(`${endA}T00:00:00Z`).getTime();
  const startBTime = new Date(`${startB}T00:00:00Z`).getTime();
  const endBTime = new Date(`${endB}T00:00:00Z`).getTime();

  return startATime < endBTime && startBTime < endATime;
}

function formatICalDate(raw: string): string {
  // Convert YYYYMMDD or YYYYMMDDTHHMMSS to YYYY-MM-DD
  const clean = raw.replace(/[^0-9]/g, "").substring(0, 8);
  if (clean.length < 8) return raw;
  return `${clean.substring(0, 4)}-${clean.substring(4, 6)}-${clean.substring(6, 8)}`;
}

/**
 * Generate a feed URL for a property's iCal export
 */
export function getExportFeedUrl(propertyId: string, baseUrl: string): string {
  return `${baseUrl}/api/ical/${propertyId}`;
}

/**
 * Sync interval in ms (15 minutes)
 */
export const SYNC_INTERVAL_MS = 15 * 60 * 1000;

/**
 * Merge external events into local calendar, returning sync results
 */
export function mergeEvents(
  localEvents: ICalEventData[],
  externalEvents: ICalEventData[],
  sourceName: string
): SyncResult {
  const conflicts = detectConflicts(localEvents, externalEvents, sourceName);
  const newEvents = externalEvents.filter(
    (ext) => !localEvents.some((loc) => loc.uid === ext.uid)
  );

  return {
    imported: newEvents.length,
    conflicts,
    errors: [],
  };
}
