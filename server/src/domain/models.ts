// Plain data shapes the services work with. They don't know about Postgres or HTTP.
export type User = {
  id: string;
  name: string;
  language: string;
  tokenHash: string;
  createdAt: Date;
  updatedAt: Date;
};

export type Parent = {
  id: string;
  userId: string;
  name: string;
  relation: string;
  phone: string;
  language: string;
  ritualDay: number;
  ritualTime: string;
  createdAt: Date;
  updatedAt: Date;
};

export type ProfileFields = Pick<User, "name" | "language">;
export type ParentFields = Pick<Parent, "name" | "relation" | "phone" | "language" | "ritualDay" | "ritualTime">;

export type Audience = "any" | "parent" | "grandparent";
export type QuestionStatus = "current" | "talked" | "skipped";

export type Question = {
  id: string;
  slug: string;
  level: number;
  theme: string;
  textEn: string;
  audience: Audience;
  sortOrder: number;
  active: boolean;
};

/** One question as it was given to one parent. */
export type QuestionEntry = {
  id: string;
  parentId: string;
  questionId: string;
  status: QuestionStatus;
  assignedAt: Date;
  resolvedAt: Date | null;
  question: Question;
};

export type Addressee = "female" | "male" | "any";

export type QuestionTranslation = {
  questionId: string;
  language: string;
  addressee: Addressee;
  text: string;
  audioKey: string | null;
};

export type CallStatus = "planned" | "debriefed";

export type Call = {
  id: string;
  parentId: string;
  questionEntryId: string | null;
  status: CallStatus;
  forecastAwkward: number | null;
  forecastJoy: number | null;
  actualAwkward: number | null;
  actualJoy: number | null;
  askedQuestion: boolean | null;
  voiceNoteKey: string | null;
  transcript: string | null;
  story: string | null;
  followUp: string | null;
  debriefedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type NewCall = Pick<Call, "parentId" | "questionEntryId" | "forecastAwkward" | "forecastJoy">;

export type CallDebrief = Pick<
  Call,
  "actualAwkward" | "actualJoy" | "askedQuestion" | "voiceNoteKey" | "transcript" | "story" | "followUp"
>;
