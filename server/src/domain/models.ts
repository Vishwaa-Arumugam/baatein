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
