import { StyleSheet, View } from "react-native";
import { colors, fonts } from "../theme";
import { AppText } from "./AppText";

export function Avatar({ name, size = 48 }: { name: string; size?: number }) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}>
      <AppText style={{ fontFamily: fonts.extrabold, fontSize: size * 0.42, color: colors.coralDeep }}>
        {initial}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { backgroundColor: colors.coralSoft, alignItems: "center", justifyContent: "center" },
});
