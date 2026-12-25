import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";
import { addMinutes, formatTime } from "../time";
import { colors, fonts, radius, space, touch } from "../theme";
import { AppText } from "./AppText";

const STEP_MINUTES = 30;

type Props = { label: string; value: string; onChange: (value: string) => void };

/** Picks a time in STEP_MINUTES steps. Works the same on iOS, Android and web. */
export function TimeStepper({ label, value, onChange }: Props) {
  const earlier = () => onChange(addMinutes(value, -STEP_MINUTES));
  const later = () => onChange(addMinutes(value, STEP_MINUTES));

  return (
    <View style={styles.wrap}>
      <AppText variant="label">{label}</AppText>
      <View style={styles.row}>
        <StepButton icon="remove" label={`${STEP_MINUTES} minutes earlier`} onPress={earlier} />
        <AppText style={styles.time} accessibilityLiveRegion="polite">
          {formatTime(value)}
        </AppText>
        <StepButton icon="add" label={`${STEP_MINUTES} minutes later`} onPress={later} />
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
