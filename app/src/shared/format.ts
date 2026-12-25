import { LANGUAGES } from "@baatein/contracts";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "09:30" → "9:30 AM" */
export function formatTime(hhmm: string): string {
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  const suffix = h < 12 ? "AM" : "PM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** 0, "09:30" → "Sundays at 9:30 AM" */
export const ritualLabel = (day: number, time: string) => `${DAY_NAMES[day]}s at ${formatTime(time)}`;

export const languageLabel = (code: string) => LANGUAGES.find((l) => l.code === code)?.label ?? code;

/** "+919876543210" → "+91 98765 43210" */
export const formatPhone = (phone: string) =>
  phone.replace(/^\+91(\d{5})(\d{5})$/, "+91 $1 $2");
