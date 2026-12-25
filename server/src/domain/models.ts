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
