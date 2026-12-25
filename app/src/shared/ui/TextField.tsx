import { useState } from "react";
import { StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import { colors, fonts, radius, space, touch } from "../theme";
import { AppText } from "./AppText";

type Props = TextInputProps & { label: string; error?: string; prefix?: string };

export function TextField({ label, error, prefix, style, ...input }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrap}>
      <AppText variant="label">{label}</AppText>
      <View
        style={[
          styles.box,
          focused && { borderColor: colors.teal },
          !!error && { borderColor: colors.error },
        ]}
      >
        {prefix ? <AppText style={styles.prefix}>{prefix}</AppText> : null}
        <TextInput
          placeholderTextColor={colors.inkMuted}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={label}
          style={[styles.input, style]}
          {...input}
        />
      </View>
      {error ? <AppText style={styles.error}>{error}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs + 2 },
  box: {
    minHeight: touch + 4,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
  },
  prefix: { fontFamily: fonts.semibold, color: colors.inkMuted, marginRight: space.sm },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.ink, paddingVertical: space.md },
  error: { color: colors.error, fontSize: 13 },
});
