const IST_TIME_ZONE = "Asia/Kolkata";
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function parseDateOnly(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const [, yearText, monthText, dayText] = match;
  const parts = {
    year: Number(yearText),
    month: Number(monthText),
    day: Number(dayText),
  };
  const check = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  if (
    check.getUTCFullYear() !== parts.year
    || check.getUTCMonth() !== parts.month - 1
    || check.getUTCDate() !== parts.day
  ) {
    throw new RangeError(`Invalid calendar date: ${value}`);
  }
  return parts;
}

function istDateParts(value) {
  const dateOnly = typeof value === "string" ? parseDateOnly(value) : null;
  if (dateOnly) return dateOnly;

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) throw new RangeError("Invalid date value.");
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  return Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, Number(part.value)])
  );
}

function dayNumber(parts) {
  return Date.UTC(parts.year, parts.month - 1, parts.day) / 86400000;
}

function formatCalendarDate(parts, options) {
  return new Intl.DateTimeFormat("en-IN", {
    ...options,
    timeZone: "UTC",
  }).format(new Date(Date.UTC(parts.year, parts.month - 1, parts.day)));
}

export function toIST(utcDate) {
  const date = utcDate instanceof Date ? new Date(utcDate) : new Date(utcDate);
  if (Number.isNaN(date.getTime())) throw new RangeError("Invalid date value.");
  return date;
}

export function formatIST(utcDate, options = {}) {
  const date = utcDate instanceof Date ? utcDate : new Date(utcDate);
  if (Number.isNaN(date.getTime())) throw new RangeError("Invalid date value.");
  return new Intl.DateTimeFormat("en-IN", {
    ...options,
    timeZone: IST_TIME_ZONE,
  }).format(date);
}

export function formatRelativeDate(dateValue) {
  const parts = istDateParts(dateValue);
  const today = istDateParts(new Date());
  const diffDays = dayNumber(parts) - dayNumber(today);

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays === -1) return "Yesterday";
  if (diffDays > 0 && diffDays <= 7) {
    return formatCalendarDate(parts, { weekday: "long" });
  }

  return formatCalendarDate(parts, {
    day: "numeric",
    month: "short",
    ...(parts.year !== today.year ? { year: "numeric" } : {}),
  });
}

export function formatPickupTime(slotDate, slotTime) {
  return `${formatRelativeDate(slotDate)} at ${slotTime}`;
}

export function isToday(dateValue) {
  return dayNumber(istDateParts(dateValue)) === dayNumber(istDateParts(new Date()));
}

export function parseTime(timeValue) {
  const value = timeValue.trim().toUpperCase();
  const twelveHour = /^(\d{1,2}):([0-5]\d)\s*(AM|PM)$/.exec(value);
  if (twelveHour) {
    let hours = Number(twelveHour[1]);
    const minutes = Number(twelveHour[2]);
    if (hours < 1 || hours > 12) throw new RangeError(`Invalid time value: ${timeValue}`);
    if (twelveHour[3] === "PM" && hours !== 12) hours += 12;
    if (twelveHour[3] === "AM" && hours === 12) hours = 0;
    return { hours, minutes };
  }

  const twentyFourHour = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (twentyFourHour) {
    return { hours: Number(twentyFourHour[1]), minutes: Number(twentyFourHour[2]) };
  }
  throw new RangeError(`Invalid time value: ${timeValue}`);
}

export function formatTime(value) {
  const { hours, minutes } = value instanceof Date
    ? { hours: value.getHours(), minutes: value.getMinutes() }
    : value;
  if (!Number.isInteger(hours) || hours < 0 || hours > 23) {
    throw new RangeError(`Invalid hour value: ${hours}`);
  }
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 59) {
    throw new RangeError(`Invalid minute value: ${minutes}`);
  }
  const period = hours >= 12 ? "PM" : "AM";
  const displayHours = hours % 12 || 12;
  return `${displayHours}:${String(minutes).padStart(2, "0")} ${period}`;
}

export function getTimeRemaining(slotDate, slotTime) {
  const date = istDateParts(slotDate);
  const { hours, minutes } = parseTime(slotTime);
  const pickupInstant = Date.UTC(
    date.year,
    date.month - 1,
    date.day,
    hours,
    minutes
  ) - IST_OFFSET_MS;
  const difference = pickupInstant - Date.now();
  if (difference < 0) return null;

  const hoursRemaining = Math.floor(difference / 3600000);
  const minutesRemaining = Math.floor((difference % 3600000) / 60000);
  if (hoursRemaining > 24) {
    const days = Math.floor(hoursRemaining / 24);
    return `${days} day${days > 1 ? "s" : ""}`;
  }
  if (hoursRemaining > 0) return `${hoursRemaining}h ${minutesRemaining}m`;
  return `${minutesRemaining}m`;
}

export function isSlotAvailable(slot) {
  return Boolean(
    slot.is_active
    && slot.remaining_capacity > 0
    && slot.is_available
    && !slot.is_expired
  );
}
