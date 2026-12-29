// Plain data shapes the services work with. They don't know about Postgres or HTTP.
export type User = {
  id: string;
  name: string;
  language: string;
  tokenHash: string;
  voiceId: string | null;
  voiceConsentAt: Date | null;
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
  embedding: number[] | null;
};

/** One question as it was given to one parent. */
export type QuestionEntry = {
  id: string;
  parentId: string;
  questionId: string;
  status: QuestionStatus;
  because: string | null;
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
export type Mood = "warm" | "okay" | "low";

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
  mood: Mood | null;
  keepStory: boolean | null;
  debriefedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type NewCall = Pick<Call, "parentId" | "questionEntryId" | "forecastAwkward" | "forecastJoy">;

export type CallDebrief = Pick<
  Call,
  "actualAwkward" | "actualJoy" | "askedQuestion" | "voiceNoteKey" | "transcript" | "story" | "followUp" | "mood" | "keepStory"
>;

export type Story = {
  id: string;
  parentId: string;
  source: "check-in" | "dictated" | "photo" | "kahaani";
  callId: string | null;
  title: string | null;
  text: string;
  language: string;
  createdAt: Date;
};

export type NewStory = Omit<Story, "id" | "createdAt">;

export type KahaaniCall = {
  id: string;
  parentId: string;
  tokenHash: string;
  status: "waiting" | "done";
  interactionId: string | null;
  storyId: string | null;
  followUp: string | null;
  echoCallId: string | null;
  echo: string | null;
  finishedAt: Date | null;
  createdAt: Date;
};

export type FamilyBookStatus = "translating" | "ready" | "failed";

export type FamilyBook = {
  id: string;
  parentId: string;
  status: FamilyBookStatus;
  storyCount: number;
  originalLanguage: string;
  originalKey: string;
  translatedLanguage: string | null;
  translatedKey: string | null;
  error: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type NewFamilyBook = Pick<
  FamilyBook,
  "parentId" | "status" | "storyCount" | "originalLanguage" | "originalKey" | "translatedLanguage"
>;
