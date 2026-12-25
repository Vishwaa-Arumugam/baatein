import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";
import { colors, space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Card } from "../../../shared/ui/Card";
import { useTalkedQuestions } from "../api";

const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export function TalkedList({ parentId }: { parentId: string }) {
  const talked = useTalkedQuestions(parentId);
  const list = talked.data ?? [];

  return (
    <View style={{ gap: space.sm }}>
      <AppText variant="heading">Talked about</AppText>
      {talked.isSuccess && list.length === 0 ? (
        <AppText variant="caption">Nothing yet. Your conversations will show up here.</AppText>
      ) : null}
      {list.length > 0 ? (
        <Card style={{ gap: space.md }}>
          {list.map((q) => (
            <View key={q.entryId} style={styles.row}>
              <Ionicons name="checkmark-circle" size={20} color={colors.teal} />
              <AppText style={{ flex: 1 }}>{q.forMe.text}</AppText>
              {q.resolvedAt ? <AppText variant="caption">{shortDate(q.resolvedAt)}</AppText> : null}
            </View>
          ))}
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: space.sm },
});
