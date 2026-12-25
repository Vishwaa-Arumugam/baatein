import { ActivityIndicator, Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { colors, fonts, radius, space, touch } from "../theme";
import { AppText } from "./AppText";

type Kind = "primary" | "secondary" | "danger" | "ghost";

type Props = {
  title: string;
  onPress: () => void;
  kind?: Kind;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Use only one "primary" button per screen. */
export function Button({ title, onPress, kind = "primary", loading, disabled, style }: Props) {
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        styles.base,
        styles[kind],
        pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
        inactive && { opacity: 0.6 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={kind === "primary" ? colors.white : colors.coralDeep} />
      ) : (
        <AppText style={[styles.text, { color: textColor[kind] }]}>{title}</AppText>
      )}
    </Pressable>
  );
}

const textColor: Record<Kind, string> = {
  primary: colors.white,
  secondary: colors.ink,
  danger: colors.error,
  ghost: colors.coralDeep,
};

const styles = StyleSheet.create({
  base: {
    minHeight: touch + 4,
    borderRadius: radius.pill,
    paddingHorizontal: space.xl,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: { backgroundColor: colors.coralDeep },
  secondary: { backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.line },
  danger: { backgroundColor: colors.card, borderWidth: 1.5, borderColor: "#F3C7C2" },
  ghost: { backgroundColor: "transparent" },
  text: { fontFamily: fonts.bold, fontSize: 16 },
});
