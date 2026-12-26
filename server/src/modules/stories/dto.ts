import type { LanguageCode, StoryDto } from "@baatein/contracts";
import type { Story } from "../../domain/models.js";

export function toStoryDto(story: Story): StoryDto {
  return {
    id: story.id,
    source: story.source,
    title: story.title,
    text: story.text,
    language: story.language as LanguageCode,
    createdAt: story.createdAt.toISOString(),
  };
}
