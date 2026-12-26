import type { Mood } from "@baatein/contracts";
import { router } from "expo-router";
import { StyleSheet } from "react-native";
import { colors, space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Button } from "../../../shared/ui/Button";
import { Card } from "../../../shared/ui/Card";

type Props = { mood: Mood | null; name: string; parentId: string };

/**
 * If Sarvam Prism heard that the parent seemed low, suggest another call soon.
 * More human contact, never advice.
 */
export function MoodNudge({ mood, name, parentId }: Props) {
  if (mood !== "low") return null;

  return (
    <Card style={styles.card}>
      <AppText variant="heading">{name} seemed a little low</AppText>
      <AppText>A short call in the next day or two, just to say hi, could mean a lot.</AppText>
      <Button title={`Call ${name} again soon`} kind="secondary" onPress={() => router.push(`/parent/${parentId}/call`)} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.sm, backgroundColor: colors.coralSoft, borderColor: colors.coral },
});
