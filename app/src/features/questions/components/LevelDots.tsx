import { LEVELS } from "@baatein/contracts";
import { StyleSheet, View } from "react-native";
import { colors } from "../../../shared/theme";

/** ●●○○ : how far up the ladder this question is. */
export function LevelDots({ level }: { level: number }) {
  return (
    <View style={styles.row} accessibilityLabel={`Level ${level} of ${LEVELS.length}`}>
      {LEVELS.map((step) => (
        <View key={step.level} style={[styles.dot, step.level <= level && styles.filled]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.line },
  filled: { backgroundColor: colors.coral },
});
