const MINUTES_PER_DAY = 24 * 60;

/** "09:30" → 570 (minutes since midnight). */
export function toMinutes(hhmm: string): number {
  const [hours = 0, minutes = 0] = hhmm.split(":").map(Number);
  return hours * 60 + minutes;
}

/** 570 → "09:30". */
export function fromMinutes(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${pad(hours)}:${pad(minutes)}`;
}

/** Adds (or subtracts) minutes, wrapping past midnight: "23:30" + 60 → "00:30". */
export function addMinutes(hhmm: string, minutesToAdd: number): string {
  let total = toMinutes(hhmm) + minutesToAdd;
  if (total < 0) total += MINUTES_PER_DAY;
  if (total >= MINUTES_PER_DAY) total -= MINUTES_PER_DAY;
  return fromMinutes(total);
}

/** "09:30" → "9:30 AM", "13:05" → "1:05 PM". */
export function formatTime(hhmm: string): string {
  const [hours = 0, minutes = 0] = hhmm.split(":").map(Number);

  let suffix = "AM";
  if (hours >= 12) suffix = "PM";

  let displayHours = hours % 12;
  if (displayHours === 0) displayHours = 12;

  return `${displayHours}:${pad(minutes)} ${suffix}`;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}
