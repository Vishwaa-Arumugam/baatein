import type { StoryDto } from "@baatein/contracts";
import { StyleSheet } from "react-native";
import { shortDate } from "../../../shared/format";
import { space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Card } from "../../../shared/ui/Card";

/** One page of the Family Book. */
export function StoryCard({ story }: { story: StoryDto }) {
  let source = "From a call";
  if (story.source === "dictated") source = "Told by you";
  if (story.source === "photo") source = "From a photo";
  if (story.source === "kahaani") source = "From a Kahaani Call";

  return (
    <Card style={styles.card}>
      <AppText variant="heading">{story.title ?? "A memory"}</AppText>
      <AppText variant="caption">
        {source} · {shortDate(story.createdAt)}
      </AppText>
      <AppText style={styles.text}>{story.text}</AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.xs },
  text: { fontSize: 16, lineHeight: 25, marginTop: space.xs },
});
