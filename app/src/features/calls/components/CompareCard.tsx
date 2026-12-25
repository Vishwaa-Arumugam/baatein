import { StyleSheet, View } from "react-native";
import { colors, fonts, space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Card } from "../../../shared/ui/Card";

type Props = { title: string; guess: number; actual: number; verdict: string };

/** "Awkward: you guessed 7 → it was 2". */
export function CompareCard({ title, guess, actual, verdict }: Props) {
  return (
    <Card style={styles.card}>
      <AppText variant="label">{title}</AppText>
      <View style={styles.row}>
        <Score label="You guessed" value={guess} muted />
        <AppText style={styles.arrow}>→</AppText>
        <Score label="It was" value={actual} />
      </View>
      <AppText style={styles.verdict}>{verdict}</AppText>
    </Card>
  );
}

function Score({ label, value, muted = false }: { label: string; value: number; muted?: boolean }) {
  let color: string = colors.coralDeep;
  if (muted) color = colors.inkMuted;

  return (
    <View style={styles.score}>
      <AppText variant="caption">{label}</AppText>
      <AppText style={[styles.number, { color }]}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.sm },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-around" },
  score: { alignItems: "center" },
  number: { fontFamily: fonts.extrabold, fontSize: 44, lineHeight: 52 },
  arrow: { fontSize: 28, color: colors.inkMuted },
  verdict: { fontFamily: fonts.semibold, color: colors.teal, textAlign: "center" },
});
