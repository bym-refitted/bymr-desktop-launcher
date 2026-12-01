const relativeTime = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

const timeUnits: [Intl.RelativeTimeFormatUnit, number][] = [
  ["day", 86_400_000],
  ["hour", 3_600_000],
  ["minute", 60_000],
];

/**
 * Describes how long ago a moment was, in its largest whole unit, e.g. "3 hours ago" or "yesterday".
 *
 * @param {Date} date - The moment to describe.
 * @returns {string} The relative time, or "just now" for anything under a minute.
 */
export const timeAgo = (date: Date) => {
  const elapsed = date.getTime() - Date.now();
  const match = timeUnits.find(([, size]) => Math.abs(elapsed) >= size);

  if (!match) return "just now";

  const [unit, size] = match;

  return relativeTime.format(Math.round(elapsed / size), unit);
};

/**
 * Writes a count with its noun, adding an "s" for anything but one, e.g. "1 friend" or "3 friends".
 *
 * @param {number} count - How many there are.
 * @param {string} noun - The singular noun, e.g. "friend".
 * @returns {string} The count and noun together.
 */
export const countOf = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;

const eventDate = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short" });

const eventTime = new Intl.DateTimeFormat(undefined, { dateStyle: "full", timeStyle: "short" });

/**
 * Writes how long is left until a moment, e.g. "12 days", "3d 4h", "5h 12m" or "8m". A week or more
 * is given in days alone, since the hours stop mattering that far out.
 *
 * @param {number} milliseconds - The time left.
 * @returns {string} The time left, or "0m" once it has passed.
 */
export const timeLeft = (milliseconds: number) => {
  const minutes = Math.max(0, Math.floor(milliseconds / 60_000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);

  if (days >= 7) return `${days} days`;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;

  return `${minutes}m`;
};

/**
 * Writes an event's date in the player's own time zone, e.g. "Thu 10 Dec".
 *
 * @param {number} seconds - The moment, in Unix seconds.
 * @returns {string} The short date.
 */
export const shortDate = (seconds: number) => eventDate.format(seconds * 1000);

/**
 * Writes an event's exact local time for a tooltip, e.g. "Thursday 10 December 2026 at 00:00".
 *
 * @param {number} seconds - The moment, in Unix seconds.
 * @returns {string} The full local date and time.
 */
export const fullTime = (seconds: number) => eventTime.format(seconds * 1000);
