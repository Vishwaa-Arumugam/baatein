import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useDeleteParent, useParent } from "../../../features/parents/api";
import { formatPhone, languageLabel, ritualLabel } from "../../../shared/format";
import { colors, space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Avatar } from "../../../shared/ui/Avatar";
import { Button } from "../../../shared/ui/Button";
import { Card } from "../../../shared/ui/Card";
import { ErrorNote } from "../../../shared/ui/ErrorNote";
import { Screen } from "../../../shared/ui/Screen";

export default function ParentDetails() {
  const { parentId } = useLocalSearchParams<{ parentId: string }>();
  const parent = useParent(parentId);
  const deleteParent = useDeleteParent(parentId);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (parent.isPending) return <ActivityIndicator color={colors.coral} style={{ flex: 1 }} />;
  if (parent.isError)
    return (
      <Screen edges={["bottom"]}>
        <ErrorNote message={parent.error.message} />
      </Screen>
    );

  const p = parent.data;
  const remove = () =>
    deleteParent.mutate(undefined, {
      onSuccess: () => (router.canGoBack() ? router.back() : router.replace("/")),
    });

  return (
    <Screen
      edges={["bottom"]}
      footer={
        <Button title="Edit details" onPress={() => router.push(`/parent/${p.id}/edit`)} />
      }
    >
      <View style={styles.hero}>
        <Avatar name={p.name} size={88} />
        <AppText variant="title">{p.name}</AppText>
        <AppText variant="caption">{p.relation}</AppText>
      </View>

      <Card style={styles.details}>
        <Row icon="call-outline" label="Phone" value={formatPhone(p.phone)} />
        <Row icon="language-outline" label="Language" value={languageLabel(p.language)} />
        <Row icon="calendar-outline" label="Weekly call" value={ritualLabel(p.ritualDay, p.ritualTime)} highlight />
      </Card>

      <View style={{ gap: space.sm }}>
        {deleteParent.isError ? <ErrorNote message={deleteParent.error.message} /> : null}
        {confirmDelete ? (
          <Card style={{ gap: space.md }}>
            <AppText>
              Remove {p.name} from Baatein? Their details will be deleted. This can't be undone.
            </AppText>
            <Button title={`Yes, remove ${p.name}`} kind="danger" onPress={remove} loading={deleteParent.isPending} />
            <Button title="Keep" kind="ghost" onPress={() => setConfirmDelete(false)} />
          </Card>
        ) : (
          <Button title="Remove" kind="ghost" onPress={() => setConfirmDelete(true)} />
        )}
      </View>
    </Screen>
  );
}

type IconName = React.ComponentProps<typeof Ionicons>["name"];

function Row({ icon, label, value, highlight }: { icon: IconName; label: string; value: string; highlight?: boolean }) {
  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={20} color={highlight ? colors.teal : colors.inkMuted} />
      <View style={{ flex: 1 }}>
        <AppText variant="caption">{label}</AppText>
        <AppText style={highlight ? { color: colors.teal } : undefined}>{value}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: "center", gap: space.sm, paddingTop: space.md },
  details: { gap: space.lg },
  row: { flexDirection: "row", alignItems: "center", gap: space.md },
});
