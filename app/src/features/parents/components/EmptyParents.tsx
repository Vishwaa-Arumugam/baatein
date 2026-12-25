import { StyleSheet, View } from "react-native";
import { colors, space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Card } from "../../../shared/ui/Card";

/** Shown on Home before anyone has been added. */
export function EmptyParents() {
  return (
    <Card style={styles.card}>
      {/* The faint "sun" in the corner. */}
      <View style={styles.sun} />
      <AppText variant="heading">Start with one person</AppText>
      <AppText style={{ color: colors.inkMuted }}>
        Add Amma, Appa or whoever you'd like to call more. We'll help you keep a small weekly ritual.
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.sm, overflow: "hidden", paddingVertical: space.xl },
  sun: {
    position: "absolute",
    top: -40,
    right: -40,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.coralSoft,
  },
});
