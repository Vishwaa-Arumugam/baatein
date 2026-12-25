import { StyleSheet, Text, type TextProps } from "react-native";
import { colors, fonts } from "../theme";

type Variant = "display" | "title" | "heading" | "body" | "label" | "caption";

export function AppText({ variant = "body", style, ...rest }: TextProps & { variant?: Variant }) {
  return <Text style={[styles.base, styles[variant], style]} {...rest} />;
}

const styles = StyleSheet.create({
  base: { color: colors.ink, fontFamily: fonts.regular },
  display: { fontFamily: fonts.extrabold, fontSize: 40, lineHeight: 48 },
  title: { fontFamily: fonts.extrabold, fontSize: 28, lineHeight: 36 },
  heading: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24 },
  body: { fontSize: 16, lineHeight: 24 },
  label: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: colors.inkMuted },
  caption: { fontSize: 13, lineHeight: 18, color: colors.inkMuted },
});
