// Shared between the server and the app, so both check data with the same rules.
import { z } from "zod";

// The 11 languages Sarvam's Bulbul voices support.
export const LANGUAGES = [
  { code: "hi-IN", label: "हिन्दी", english: "Hindi" },
  { code: "ta-IN", label: "தமிழ்", english: "Tamil" },
  { code: "te-IN", label: "తెలుగు", english: "Telugu" },
  { code: "kn-IN", label: "ಕನ್ನಡ", english: "Kannada" },
  { code: "ml-IN", label: "മലയാളം", english: "Malayalam" },
  { code: "bn-IN", label: "বাংলা", english: "Bengali" },
  { code: "mr-IN", label: "मराठी", english: "Marathi" },
  { code: "gu-IN", label: "ગુજરાતી", english: "Gujarati" },
  { code: "pa-IN", label: "ਪੰਜਾਬੀ", english: "Punjabi" },
  { code: "od-IN", label: "ଓଡ଼ିଆ", english: "Odia" },
  { code: "en-IN", label: "English", english: "English" },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];
const languageCodes = LANGUAGES.map((l) => l.code) as [LanguageCode, ...LanguageCode[]];

export const RELATIONS = ["Amma", "Appa", "Dadi", "Nani", "Dada", "Nana", "Other"] as const;
export type Relation = (typeof RELATIONS)[number];

export const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const name = z
  .string()
  .trim()
  .min(1, "Please enter a name")
  .max(50, "Keep it under 50 characters");

const language = z.enum(languageCodes, "Pick a language");

/** Turns "98765 43210", "+91-98765-43210" or "098765 43210" into "+919876543210". */
export function normalizeIndianPhone(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `+91${digits.slice(1)}`;
  if (digits.length === 10) return `+91${digits}`;
  return input.trim();
}

const phone = z
  .string()
  .transform(normalizeIndianPhone)
  .pipe(z.string().regex(/^\+91[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number"));

const ritualDay = z.number("Pick a day").int().min(0, "Pick a day").max(6, "Pick a day");
const ritualTime = z
  .string("Pick a time")
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour HH:mm time, like 09:30");

export const createUserInput = z.object({ name, language });
export const updateMeInput = createUserInput.partial();

export const createParentInput = z.object({
  name,
  relation: z.enum(RELATIONS, "Pick a relation"),
  phone,
  language,
  ritualDay,
  ritualTime,
});
export const updateParentInput = createParentInput.partial();

export type CreateUserInput = z.input<typeof createUserInput>;
export type UpdateMeInput = z.input<typeof updateMeInput>;
export type CreateParentInput = z.input<typeof createParentInput>;
export type UpdateParentInput = z.input<typeof updateParentInput>;

// What the API sends back. Dates are ISO strings because JSON has no date type.
export type UserDto = {
  id: string;
  name: string;
  language: LanguageCode;
  /** The user saved their own voice, so the parent's version of each question plays in it. */
  hasOwnVoice: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ParentDto = {
  id: string;
  name: string;
  relation: Relation;
  phone: string;
  language: LanguageCode;
  ritualDay: number;
  ritualTime: string;
  createdAt: string;
  updatedAt: string;
};

export type CreateUserResponse = { user: UserDto; token: string };

export type ApiErrorBody = {
  error: {
    code: "validation_failed" | "unauthorized" | "not_found" | "rate_limited" | "unavailable" | "internal";
    message: string;
    /** Field name → first problem, only for validation_failed. */
    fields?: Record<string, string>;
  };
};

/** Flattens zod issues into { field: "first message" } for forms and API errors. */
export function fieldErrors(error: {
  issues: readonly { path: readonly PropertyKey[]; message: string }[];
}): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    let field = issue.path.map(String).join(".");
    if (field === "") field = "_";
    // Keep only the first problem for each field.
    if (!(field in out)) out[field] = issue.message;
  }
  return out;
}

// ---------- Question ladder ----------

export const LEVELS = [
  { level: 1, name: "Everyday" },
  { level: 2, name: "Memory" },
  { level: 3, name: "Meaning" },
  { level: 4, name: "Legacy" },
] as const;
export const MAX_LEVEL = 4;
/** Talking about this many questions unlocks the next level. */
export const TALKS_PER_LEVEL = 2;

/** Who a question suits. "parent" questions say things like "What was I like as a baby?". */
export type Audience = "any" | "parent" | "grandparent";

export function audienceFor(relation: string): Audience {
  if (relation === "Amma" || relation === "Appa") return "parent";
  if (["Dadi", "Nani", "Dada", "Nana"].includes(relation)) return "grandparent";
  return "any";
}

/** Who the question is spoken to. Many Indian languages change verb endings for a woman vs a man. */
export type Addressee = "female" | "male" | "any";

export function addresseeFor(relation: string): Addressee {
  if (["Amma", "Dadi", "Nani"].includes(relation)) return "female";
  if (["Appa", "Dada", "Nana"].includes(relation)) return "male";
  return "any";
}

export type QuestionStatus = "current" | "talked" | "skipped";

export type LocalizedText = {
  /** The language the text is actually in. */
  language: LanguageCode;
  text: string;
  /** False when we wanted another language but fell back to English (e.g. translation is unavailable). */
  translated: boolean;
};

export type QuestionDto = {
  /** The id of this parent's copy of the question; send it back when marking it talked or skipped. */
  entryId: string;
  level: number;
  theme: string;
  textEn: string;
  /** In the app user's own language: what they read and hear. */
  forMe: LocalizedText;
  /** In the parent's language, so the user knows how to say it. Null when both speak the same language. */
  forParent: LocalizedText | null;
  status: QuestionStatus;
  /** When picked to follow on from the last call: what the parent talked about. */
  because: string | null;
  assignedAt: string;
  resolvedAt: string | null;
};

export type LadderProgress = {
  talkedCount: number;
  unlockedLevel: number;
  /** How many more conversations until the next level; null once every level is open. */
  talksToNextLevel: number | null;
};

export type CurrentQuestionResponse = {
  /** Null only when this parent has talked through the whole bank. */
  question: QuestionDto | null;
  progress: LadderProgress;
};

export const questionAudioInput = z.object({ for: z.enum(["me", "parent"]) });
export type QuestionAudioInput = z.infer<typeof questionAudioInput>;
/** `url` is a path on the API server, e.g. "/media/audio/questions/…mp3". */
export type QuestionAudioResponse = { url: string };

// ---------- Calls: guess before, check in after ----------

export const SCALE_MIN = 1;
export const SCALE_MAX = 10;
/** A voice note longer than this is cut off (Saaras' quick API takes up to 30 seconds). */
export const VOICE_NOTE_MAX_SECONDS = 30;

const scale = z.coerce
  .number("Pick a number")
  .int()
  .min(SCALE_MIN, "Pick a number from 1 to 10")
  .max(SCALE_MAX, "Pick a number from 1 to 10");

/** Accurate guesses this many calls in a row means the forecast has done its job. */
export const CALIBRATED_AFTER = 3;
/** "Accurate" = within this many points of how it really went. */
export const CALIBRATION_MARGIN = 1;

/** The forecast is optional only once the user is calibrated (the server checks that). */
export const startCallInput = z.object({
  parentId: z.uuid(),
  questionEntryId: z.uuid().optional(),
  forecastAwkward: scale.optional(),
  forecastJoy: scale.optional(),
});
export type StartCallInput = z.input<typeof startCallInput>;

/** Sent as multipart form fields (all strings), next to an optional `voiceNote` file. */
export const debriefInput = z.object({
  actualAwkward: scale,
  actualJoy: scale,
  askedQuestion: z.enum(["true", "false"]).transform((value) => value === "true"),
});
export type DebriefFields = { actualAwkward: number; actualJoy: number; askedQuestion: boolean };

export type Feelings = { awkward: number; joy: number };
export type Mood = "warm" | "okay" | "low";

export type CallDto = {
  id: string;
  parentId: string;
  status: "planned" | "debriefed";
  /** The question they planned to ask, in the user's language. */
  question: LocalizedText | null;
  /** Null when the user skipped guessing because their guesses were already accurate. */
  forecast: Feelings | null;
  actual: Feelings | null;
  askedQuestion: boolean | null;
  /** What Saaras heard in the voice note. */
  transcript: string | null;
  /** The story the parent shared, in a sentence or two. */
  story: string | null;
  /** Something to ask about next time. */
  followUp: string | null;
  /** How the parent seemed, as judged by Sarvam Prism from the voice note. */
  mood: Mood | null;
  /** Sarvam Prism found a story worth keeping, and it was added to the Family Book. */
  keptInFamilyBook: boolean;
  createdAt: string;
  debriefedAt: string | null;
};

/** How this parent's calls have gone compared to the guesses, across every check-in so far. */
export type CallInsight = {
  checkIns: number;
  /** Check-ins that had a guess to compare with. */
  guessed: number;
  easierThanFeared: number;
  happierThanExpected: number;
  /** The last few guesses were accurate, so Baatein stops asking for them. */
  calibrated: boolean;
};

export type CallResponse = { call: CallDto; insight: CallInsight };
export type PendingCallResponse = { call: CallDto | null };
export type CallSummaryResponse = { insight: CallInsight };

// ---------- Family Book ----------

export type StoryDto = {
  id: string;
  source: "check-in" | "dictated" | "photo" | "kahaani";
  title: string | null;
  text: string;
  language: LanguageCode;
  createdAt: string;
};

export type FamilyBookDto = {
  id: string;
  status: "translating" | "ready" | "failed";
  storyCount: number;
  /** Path on the API server, e.g. "/media/books/…html". */
  original: { language: LanguageCode; url: string };
  /** The book in the parent's language, made by Sarvam Document AI. Null if not needed or not ready. */
  translated: { language: LanguageCode; url: string } | null;
  /** The language being translated into while status is "translating". */
  translatingTo: LanguageCode | null;
  error: string | null;
  createdAt: string;
};

export type FamilyBookResponse = { book: FamilyBookDto | null };

// ---------- Kahaani Call (Sarvam Voice Agents) ----------

export type KahaaniDto = {
  id: string;
  /** "waiting" until the parent has talked to the story agent. */
  status: "waiting" | "done";
  /** What the parent shared, saved in the Family Book. */
  story: StoryDto | null;
  /** Something to ask them about when you call. */
  followUp: string | null;
  /** Appreciation echo: the agent asked about your last call first, and this is how it felt to them. */
  askedAboutLastCall: boolean;
  echo: string | null;
  createdAt: string;
  finishedAt: string | null;
};

export type KahaaniResponse = { kahaani: KahaaniDto | null };
/** `link` is a path on the server, e.g. "/kahaani/abc…"; it's only shown once, when the link is made. */
export type NewKahaaniResponse = { kahaani: KahaaniDto; link: string };

/** What the parent's page shows, and which Samvaad agent it talks to. */
export type KahaaniInviteDto = {
  status: "waiting" | "done";
  parentName: string;
  childName: string;
  language: LanguageCode;
  /** In the parent's language. */
  invite: string;
  /** The agent's first words, in the parent's language. */
  greeting: string;
  /** Shown after the talk, in the parent's language. */
  thanks: string;
  agent: { orgId: string; workspaceId: string; appId: string; languageName: string };
};

export const finishKahaaniInput = z.object({
  // Samvaad interaction IDs look like "20261228/98831160-19:22:26-aw167e9e".
  interactionId: z.string().max(200).regex(/^\d{8}\/[\w:.-]+$/, "Not a Samvaad interaction ID"),
  // The live transcript from the browser, used if Samvaad's copy isn't ready yet.
  lines: z
    .array(z.object({ speaker: z.enum(["agent", "parent"]), text: z.string().max(2000) }))
    .max(200)
    .default([]),
});
export type FinishKahaaniInput = z.infer<typeof finishKahaaniInput>;

/** A sentence to read aloud when saving your own voice (any language works). */
export const VOICE_SAMPLE_SECONDS = 15;
