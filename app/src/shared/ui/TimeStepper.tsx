import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";
import { formatTime } from "../format";
import { colors, fonts, radius, space, touch } from "../theme";
import { AppText } from "./AppText";

const STEP_MINUTES = 30;
const DAY_MINUTES = 24 * 60;

function shift(hhmm: string, minutes: number): string {
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  const total = (((h * 60 + m + minutes) % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** Picks a time in 15-minute steps. Works the same on iOS, Android and web. */
export function TimeStepper({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <View style={styles.wrap}>
      <AppText variant="label">{label}</AppText>
      <View style={styles.row}>
        <StepButton icon="remove" label="15 minutes earlier" onPress={() => onChange(shift(value, -STEP_MINUTES))} />
        <AppText style={styles.time} accessibilityLiveRegion="polite">
          {formatTime(value)}
        </AppText>
        <StepButton icon="add" label="15 minutes later" onPress={() => onChange(shift(value, STEP_MINUTES))} />
      </View>
    </View>
  );
}

function StepButton({ icon, label, onPress }: { icon: "add" | "remove"; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.step, pressed && { backgroundColor: colors.tealSoft }]}
    >
      <Ionicons name={icon} size={22} color={colors.teal} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.line,
    borderRadius: radius.md,
    padding: space.xs,
  },
  step: { width: touch, height: touch, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  time: { fontFamily: fonts.bold, fontSize: 20 },
});
