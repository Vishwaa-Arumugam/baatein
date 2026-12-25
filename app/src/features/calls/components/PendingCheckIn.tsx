import { router } from "expo-router";
import { StyleSheet } from "react-native";
import { colors, space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Button } from "../../../shared/ui/Button";
import { Card } from "../../../shared/ui/Card";
import { usePendingCall } from "../api";

/** Shown on a parent's page if a call was started but its check-in wasn't finished. */
export function PendingCheckIn({ parentId, parentName }: { parentId: string; parentName: string }) {
  const pending = usePendingCall(parentId);
  const call = pending.data?.call;
  if (!call) return null;

  return (
    <Card style={styles.card}>
      <AppText variant="heading">How did your call with {parentName} go?</AppText>
      <AppText style={{ color: colors.inkMuted }}>Take 30 seconds to check in. It's worth it.</AppText>
      <Button title="Finish check-in" kind="secondary" onPress={() => router.push(`/call/${call.id}/debrief`)} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.sm, backgroundColor: colors.tealSoft, borderColor: colors.teal },
});
