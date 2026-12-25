import { LANGUAGES } from "@baatein/contracts";
import { formatTime } from "./time";

export { formatTime };

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** 0, "09:30" → "Sundays at 9:30 AM" */
export function ritualLabel(day: number, time: string): string {
  return `${DAY_NAMES[day]}s at ${formatTime(time)}`;
}

/** "ta-IN" → "தமிழ்" */
export function languageLabel(code: string): string {
  const language = LANGUAGES.find((l) => l.code === code);
  if (!language) return code;
  return language.label;
}

/** "+919876543210" → "+91 98765 43210" */
export function formatPhone(phone: string): string {
  return phone.replace(/^\+91(\d{5})(\d{5})$/, "+91 $1 $2");
}

/** "2026-12-25T…" → "25 Dec" */
export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
