import { sql } from "drizzle-orm";
import { check, index, pgTable, smallint, text, timestamp, uuid } from "drizzle-orm/pg-core";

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

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Parent = typeof parents.$inferSelect;
export type NewParent = typeof parents.$inferInsert;
