import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { colors, space } from "../../shared/theme";
import { AppText } from "../../shared/ui/AppText";
import { Button } from "../../shared/ui/Button";
import { Screen } from "../../shared/ui/Screen";

export default function Welcome() {
  return (
    <Screen scroll={false} footer={<Button title="Get started" onPress={() => router.push("/onboarding/profile")} />}>
      {/* The faint "sun" behind the title. */}
      <View style={styles.sun} />
      <View style={styles.copy}>
        <AppText variant="display">Baatein</AppText>
        <AppText variant="title" style={styles.tagline}>
          Call home more.{"\n"}Talk about more.
        </AppText>
        <AppText style={styles.body}>
          A small weekly ritual and a good first question. Thodi si baat, bahut saara pyaar.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sun: {
    position: "absolute",
    top: -80,
    right: -90,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: colors.coralSoft,
    opacity: 0.8,
  },
  copy: { flex: 1, justifyContent: "flex-end", gap: space.md, paddingBottom: space.xl },
  tagline: { color: colors.coralDeep },
  body: { color: colors.inkMuted, fontSize: 17, lineHeight: 26 },
});
