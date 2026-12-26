import { CALIBRATED_AFTER } from "@baatein/contracts";
import { StyleSheet } from "react-native";
import { colors, space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Button } from "../../../shared/ui/Button";
import { Card } from "../../../shared/ui/Card";

/** Shown instead of the forecast once the user's guesses have become accurate. */
export function CalibratedNote({ name, onGuessAnyway }: { name: string; onGuessAnyway: () => void }) {
  return (
    <Card style={styles.card}>
      <AppText variant="heading">No need to guess any more</AppText>
      <AppText>
        Your last {CALIBRATED_AFTER} guesses about calls with {name} were spot on. You've learned how these calls really
        go, so Baatein is stepping back from this part.
      </AppText>
      <Button title="Guess anyway" kind="ghost" onPress={onGuessAnyway} style={styles.small} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.sm, backgroundColor: colors.tealSoft, borderColor: colors.teal },
  small: { alignSelf: "flex-start", minHeight: 40, paddingHorizontal: 0 },
});
