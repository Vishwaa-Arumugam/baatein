import { StyleSheet, View } from "react-native";
import { colors, radius, space } from "../theme";
import { AppText } from "./AppText";

export function ErrorNote({ message }: { message: string }) {
  return (
    <View style={styles.box} accessibilityRole="alert">
      <AppText style={styles.text}>{message}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: "#FDECEA", borderRadius: radius.md, padding: space.md },
  text: { color: colors.error, fontSize: 14 },
});
