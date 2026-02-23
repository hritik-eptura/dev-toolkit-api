/**
 * GET /api/timestamp
 * Query params:
 *   - value (string) — a unix timestamp (seconds or ms), ISO string, or empty for "now"
 *   - timezone (string) — IANA timezone name (e.g. "America/New_York"), default UTC
 */
function handleTimestamp(query) {
  const raw = query.value;
  let date;

  if (!raw) {
    date = new Date();
  } else if (/^\d+$/.test(raw)) {
    // Unix timestamp — auto-detect seconds vs milliseconds
    const num = parseInt(raw, 10);
    date = new Date(num < 1e12 ? num * 1000 : num);
  } else {
    date = new Date(raw);
  }

  if (isNaN(date.getTime())) {
    return { error: `Invalid date/time value: "${raw}"`, status: 400 };
  }

  const unixSeconds = Math.floor(date.getTime() / 1000);
  const unixMs = date.getTime();

  const result = {
    input: raw || "now",
    iso8601: date.toISOString(),
    unix: unixSeconds,
    unixMs,
    utc: date.toUTCString(),
    relative: getRelativeTime(date),
    parts: {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
      hour: date.getUTCHours(),
      minute: date.getUTCMinutes(),
      second: date.getUTCSeconds(),
      dayOfWeek: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][date.getUTCDay()],
      dayOfYear: getDayOfYear(date),
      weekNumber: getWeekNumber(date),
    },
  };

  // Add timezone-specific formatting if requested
  const tz = query.timezone;
  if (tz) {
    try {
      result.localized = date.toLocaleString("en-US", { timeZone: tz });
      result.timezone = tz;
    } catch {
      return { error: `Invalid timezone: "${tz}"`, status: 400 };
    }
  }

  return result;
}

function getRelativeTime(date) {
  const now = Date.now();
  const diff = now - date.getTime();
  const absDiff = Math.abs(diff);
  const isFuture = diff < 0;

  const seconds = Math.floor(absDiff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const months = Math.floor(days / 30);
  const years = Math.floor(days / 365);

  let text;
  if (seconds < 60) text = `${seconds} second${seconds !== 1 ? "s" : ""}`;
  else if (minutes < 60) text = `${minutes} minute${minutes !== 1 ? "s" : ""}`;
  else if (hours < 24) text = `${hours} hour${hours !== 1 ? "s" : ""}`;
  else if (days < 30) text = `${days} day${days !== 1 ? "s" : ""}`;
  else if (months < 12) text = `${months} month${months !== 1 ? "s" : ""}`;
  else text = `${years} year${years !== 1 ? "s" : ""}`;

  return isFuture ? `in ${text}` : `${text} ago`;
}

function getDayOfYear(date) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.floor((date - start) / 86400000) + 1;
}

function getWeekNumber(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
}

module.exports = { handleTimestamp };
