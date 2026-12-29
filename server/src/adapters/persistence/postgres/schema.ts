import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  // $onUpdate makes Drizzle set this automatically on every UPDATE it runs.
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  language: text("language").notNull(),
  // Only a hash of the login token is stored, never the token itself.
  tokenHash: text("token_hash").notNull().unique(),
  // The user's own cloned voice (Sarvam Content Studio / Instant Voice Cloning), only with their consent.
  voiceId: text("voice_id"),
  voiceConsentAt: timestamp("voice_consent_at", { withTimezone: true }),
  ...timestamps,
});

export const parents = pgTable(
  "parents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Deleting a user also deletes their parents.
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    relation: text("relation").notNull(),
    phone: text("phone").notNull(),
    language: text("language").notNull(),
    // 0 = Sunday ... 6 = Saturday
    ritualDay: smallint("ritual_day").notNull(),
    // "HH:mm", 24-hour, e.g. "09:30"
    ritualTime: text("ritual_time").notNull(),
    ...timestamps,
  },
  (t) => [
    index("parents_user_id_idx").on(t.userId),
    check("parents_phone_check", sql`${t.phone} ~ '^\\+91[6-9][0-9]{9}$'`),
    check("parents_ritual_day_check", sql`${t.ritualDay} BETWEEN 0 AND 6`),
    check("parents_ritual_time_check", sql`${t.ritualTime} ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'`),
  ],
);

/** The shared question bank. Filled from modules/questions/bank.ts every time the server starts. */
export const questions = pgTable(
  "questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // A stable name like "l2-first-film", so re-syncing the bank updates rows instead of duplicating them.
    slug: text("slug").notNull().unique(),
    level: smallint("level").notNull(),
    theme: text("theme").notNull(),
    textEn: text("text_en").notNull(),
    audience: text("audience", { enum: ["any", "parent", "grandparent"] }).notNull().default("any"),
    sortOrder: smallint("sort_order").notNull().default(0),
    // Questions removed from the bank are switched off, not deleted, so history keeps working.
    active: boolean("active").notNull().default(true),
    // Meaning vector from Token Factory embeddings (embeddinggemma-2), made once and reused.
    embedding: jsonb("embedding").$type<number[]>(),
    ...timestamps,
  },
  (t) => [
    check("questions_level_check", sql`${t.level} BETWEEN 1 AND 4`),
    check("questions_audience_check", sql`${t.audience} IN ('any', 'parent', 'grandparent')`),
  ],
);

/** One row per question, language and addressee, saved the first time it's needed so we pay Sarvam only once. */
export const questionTranslations = pgTable(
  "question_translations",
  {
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    language: text("language").notNull(),
    // Who it's said to: "female" / "male" change verb endings in many Indian languages.
    addressee: text("addressee", { enum: ["female", "male", "any"] }).notNull().default("any"),
    text: text("text").notNull(),
    // Where the spoken (Bulbul) version is stored, once someone presses Listen.
    audioKey: text("audio_key"),
    createdAt: timestamps.createdAt,
  },
  (t) => [
    primaryKey({ columns: [t.questionId, t.language, t.addressee] }),
    check("question_translations_addressee_check", sql`${t.addressee} IN ('female', 'male', 'any')`),
  ],
);

/** Each parent's journey through the bank: which questions they got and what happened. */
export const parentQuestions = pgTable(
  "parent_questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    parentId: uuid("parent_id")
      .notNull()
      .references(() => parents.id, { onDelete: "cascade" }),
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    status: text("status", { enum: ["current", "talked", "skipped"] }).notNull().default("current"),
    // When this question was picked to follow on from something the parent said, what that was.
    because: text("because"),
    assignedAt: timestamp("assigned_at", { withTimezone: true }).notNull().defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (t) => [
    unique("parent_questions_parent_question_unique").on(t.parentId, t.questionId),
    // At most one "current" question per parent, even if two requests race.
    uniqueIndex("parent_questions_one_current_idx").on(t.parentId).where(sql`${t.status} = 'current'`),
    check("parent_questions_status_check", sql`${t.status} IN ('current', 'talked', 'skipped')`),
  ],
);

/** One call to a parent: the guess before, and how it really went after. */
export const callSessions = pgTable(
  "call_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    parentId: uuid("parent_id")
      .notNull()
      .references(() => parents.id, { onDelete: "cascade" }),
    // The question they planned to ask. Kept even if the question history is cleared.
    questionEntryId: uuid("question_entry_id").references(() => parentQuestions.id, { onDelete: "set null" }),
    // "planned" until the after-call check-in is done, then "debriefed".
    status: text("status", { enum: ["planned", "debriefed"] }).notNull().default("planned"),
    // Before the call, 1–10. Null once the user's guesses are accurate and Baatein stops asking.
    forecastAwkward: smallint("forecast_awkward"),
    forecastJoy: smallint("forecast_joy"),
    // After the call, 1–10.
    actualAwkward: smallint("actual_awkward"),
    actualJoy: smallint("actual_joy"),
    askedQuestion: boolean("asked_question"),
    // The after-call voice note: where it's stored, and what Saaras heard.
    voiceNoteKey: text("voice_note_key"),
    transcript: text("transcript"),
    // What Sarvam 105B pulled out of the voice note.
    story: text("story"),
    followUp: text("follow_up"),
    // What Sarvam Prism decided about the voice note.
    mood: text("mood", { enum: ["warm", "okay", "low"] }),
    keepStory: boolean("keep_story"),
    debriefedAt: timestamp("debriefed_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("call_sessions_parent_id_idx").on(t.parentId),
    check("call_sessions_status_check", sql`${t.status} IN ('planned', 'debriefed')`),
    check(
      "call_sessions_forecast_check",
      sql`(${t.forecastAwkward} IS NULL OR ${t.forecastAwkward} BETWEEN 1 AND 10) AND (${t.forecastJoy} IS NULL OR ${t.forecastJoy} BETWEEN 1 AND 10)`,
    ),
    check(
      "call_sessions_actual_check",
      sql`(${t.actualAwkward} IS NULL OR ${t.actualAwkward} BETWEEN 1 AND 10) AND (${t.actualJoy} IS NULL OR ${t.actualJoy} BETWEEN 1 AND 10)`,
    ),
  ],
);

/** The Family Book: stories kept from check-ins (chosen by Sarvam Prism), dictated, read from photos, or told in a Kahaani Call. */
export const stories = pgTable(
  "stories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    parentId: uuid("parent_id")
      .notNull()
      .references(() => parents.id, { onDelete: "cascade" }),
    source: text("source", { enum: ["check-in", "dictated", "photo", "kahaani"] }).notNull(),
    callId: uuid("call_id").references(() => callSessions.id, { onDelete: "set null" }),
    title: text("title"),
    text: text("text").notNull(),
    // The language `text` is written in (the user's language when it was saved).
    language: text("language").notNull(),
    createdAt: timestamps.createdAt,
  },
  (t) => [
    index("stories_parent_id_idx").on(t.parentId),
    check("stories_source_check", sql`${t.source} IN ('check-in', 'dictated', 'photo', 'kahaani')`),
  ],
);

/** A made Family Book: the original (user's language) and, when needed, Document AI's translation. */
export const familyBooks = pgTable(
  "family_books",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    parentId: uuid("parent_id")
      .notNull()
      .references(() => parents.id, { onDelete: "cascade" }),
    status: text("status", { enum: ["translating", "ready", "failed"] }).notNull(),
    storyCount: smallint("story_count").notNull(),
    originalLanguage: text("original_language").notNull(),
    originalKey: text("original_key").notNull(),
    // Null when the parent reads the same language as the user (nothing to translate).
    translatedLanguage: text("translated_language"),
    translatedKey: text("translated_key"),
    error: text("error"),
    ...timestamps,
  },
  (t) => [
    index("family_books_parent_id_idx").on(t.parentId),
    check("family_books_status_check", sql`${t.status} IN ('translating', 'ready', 'failed')`),
  ],
);

/**
 * A Kahaani Call: a link the user sends their parent, who opens it and tells a story to a
 * Sarvam Voice Agent. The story goes into the Family Book and comes back to the user as a nudge to call.
 */
export const kahaaniCalls = pgTable(
  "kahaani_calls",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    parentId: uuid("parent_id")
      .notNull()
      .references(() => parents.id, { onDelete: "cascade" }),
    // Only a hash of the link's token is stored, like login tokens.
    tokenHash: text("token_hash").notNull().unique(),
    status: text("status", { enum: ["waiting", "done"] }).notNull().default("waiting"),
    interactionId: text("interaction_id"),
    storyId: uuid("story_id").references(() => stories.id, { onDelete: "set null" }),
    // "Ask her about…": the follow-up handed back to the user.
    followUp: text("follow_up"),
    // Appreciation echo: the user's recent call the agent asks about first, and how it felt to the parent.
    echoCallId: uuid("echo_call_id").references(() => callSessions.id, { onDelete: "set null" }),
    echo: text("echo"),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    createdAt: timestamps.createdAt,
  },
  (t) => [
    index("kahaani_calls_parent_id_idx").on(t.parentId),
    check("kahaani_calls_status_check", sql`${t.status} IN ('waiting', 'done')`),
  ],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Parent = typeof parents.$inferSelect;
export type NewParent = typeof parents.$inferInsert;
