import { Pressable, StyleSheet, View } from "react-native";
import { colors, fonts, radius, space, touch } from "../theme";
import { AppText } from "./AppText";

type Option<T extends string | number> = { value: T; label: string };

type Props<T extends string | number> = {
  label: string;
  options: readonly Option<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
  error?: string;
};

/** A row of pill buttons where exactly one can be picked. */
export function ChipGroup<T extends string | number>({ label, options, value, onChange, error }: Props<T>) {
  return (
    <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <AppText variant="label">{label}</AppText>
      <View style={styles.row}>
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <Pressable
              key={String(o.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => onChange(o.value)}
              style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && { opacity: 0.8 }]}
            >
              <AppText style={[styles.text, selected && styles.selectedText]}>{o.label}</AppText>
            </Pressable>
          );
        })}
      </View>
      {error ? <AppText style={styles.error}>{error}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  row: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  chip: {
    minHeight: touch - 4,
    minWidth: touch,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  selected: { backgroundColor: colors.tealSoft, borderColor: colors.teal },
  text: { fontFamily: fonts.semibold, fontSize: 15 },
  selectedText: { color: colors.teal },
  error: { color: colors.error, fontSize: 13 },
});
