import type { ParentDto } from "@baatein/contracts";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { formatPhone, languageLabel, ritualLabel } from "../../../shared/format";
import { colors, space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Button } from "../../../shared/ui/Button";
import { Card } from "../../../shared/ui/Card";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

/** Phone, language and weekly call time, with an Edit button. */
export function ParentDetailsCard({ parent }: { parent: ParentDto }) {
  const openEdit = () => router.push(`/parent/${parent.id}/edit`);

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <AppText variant="heading">Details</AppText>
        <Button title="Edit" kind="ghost" onPress={openEdit} style={styles.edit} />
      </View>
      <DetailRow icon="call-outline" label="Phone" value={formatPhone(parent.phone)} />
      <DetailRow icon="language-outline" label="Language" value={languageLabel(parent.language)} />
      <DetailRow
        icon="calendar-outline"
        label="Weekly call"
        value={ritualLabel(parent.ritualDay, parent.ritualTime)}
        highlight
      />
    </Card>
  );
}

type RowProps = { icon: IconName; label: string; value: string; highlight?: boolean };

function DetailRow({ icon, label, value, highlight = false }: RowProps) {
  let iconColor: string = colors.inkMuted;
  let valueColor: string = colors.ink;
  if (highlight) {
    iconColor = colors.teal;
    valueColor = colors.teal;
  }

  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={20} color={iconColor} />
      <View style={{ flex: 1 }}>
        <AppText variant="caption">{label}</AppText>
        <AppText style={{ color: valueColor }}>{value}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.lg },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  edit: { minHeight: 40, paddingHorizontal: space.md },
  row: { flexDirection: "row", alignItems: "center", gap: space.md },
});
