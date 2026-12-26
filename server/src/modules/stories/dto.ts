import type { FamilyBookDto, LanguageCode, StoryDto } from "@baatein/contracts";
import type { FamilyBook, Story } from "../../domain/models.js";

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

export function toFamilyBookDto(book: FamilyBook): FamilyBookDto {
  return {
    id: book.id,
    status: book.status,
    storyCount: book.storyCount,
    original: { language: book.originalLanguage as LanguageCode, url: mediaUrl(book.originalKey) },
    translated: translatedFile(book),
    translatingTo: translatingTo(book),
    error: book.error,
    createdAt: book.createdAt.toISOString(),
  };
}

function translatedFile(book: FamilyBook): FamilyBookDto["translated"] {
  if (!book.translatedKey || !book.translatedLanguage) return null;
  return { language: book.translatedLanguage as LanguageCode, url: mediaUrl(book.translatedKey) };
}

function translatingTo(book: FamilyBook): LanguageCode | null {
  if (book.status !== "translating") return null;
  return book.translatedLanguage as LanguageCode;
}

function mediaUrl(key: string): string {
  return `/media/${key}`;
}
