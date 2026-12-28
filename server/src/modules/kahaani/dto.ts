import type { KahaaniDto } from "@baatein/contracts";
import type { KahaaniCall, Story } from "../../domain/models.js";
import { toStoryDto } from "../stories/dto.js";

export function toKahaaniDto(kahaani: KahaaniCall, story: Story | null): KahaaniDto {
  let storyDto: KahaaniDto["story"] = null;
  if (story) storyDto = toStoryDto(story);

  return {
    id: kahaani.id,
    status: kahaani.status,
    story: storyDto,
    followUp: kahaani.followUp,
    createdAt: kahaani.createdAt.toISOString(),
    finishedAt: kahaani.finishedAt?.toISOString() ?? null,
  };
}
