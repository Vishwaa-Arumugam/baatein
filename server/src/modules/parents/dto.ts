import type { LanguageCode, ParentDto, Relation } from "@baatein/contracts";
import type { Parent } from "../../domain/models.js";

export const toParentDto = (p: Parent): ParentDto => ({
  id: p.id,
  name: p.name,
  relation: p.relation as Relation,
  phone: p.phone,
  language: p.language as LanguageCode,
  ritualDay: p.ritualDay,
  ritualTime: p.ritualTime,
  createdAt: p.createdAt.toISOString(),
  updatedAt: p.updatedAt.toISOString(),
});
