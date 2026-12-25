import type { ParentDto } from "@baatein/contracts";
import { Ionicons } from "@expo/vector-icons";
import { Link } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { languageLabel, ritualLabel } from "../../../shared/format";
import { colors, radius, space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Avatar } from "../../../shared/ui/Avatar";

export function ParentCard({ parent }: { parent: ParentDto }) {
  return (
    <Link href={`/parent/${parent.id}`} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${parent.name}, ${ritualLabel(parent.ritualDay, parent.ritualTime)}`}
        style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
      >
        <Avatar name={parent.name} size={52} />
        <View style={styles.body}>
          <AppText variant="heading">{parent.name}</AppText>
          <AppText variant="caption">
            {parent.relation} · {languageLabel(parent.language)}
          </AppText>
          <View style={styles.ritual}>
            <Ionicons name="call-outline" size={14} color={colors.teal} />
            <AppText style={styles.ritualText}>{ritualLabel(parent.ritualDay, parent.ritualTime)}</AppText>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.inkMuted} />
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.lg,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: space.lg,
  },
  body: { flex: 1, gap: 2 },
  ritual: { flexDirection: "row", alignItems: "center", gap: space.xs, marginTop: space.xs },
  ritualText: { color: colors.teal, fontSize: 14 },
});
