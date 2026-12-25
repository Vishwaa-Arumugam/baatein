import type { QuestionDto } from "@baatein/contracts";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";
import { shortDate } from "../../../shared/format";
import { colors, space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Card } from "../../../shared/ui/Card";
import { useTalkedQuestions } from "../api";

/** Questions you've already talked about with this parent, newest first. */
export function TalkedList({ parentId }: { parentId: string }) {
  const talked = useTalkedQuestions(parentId);

  return (
    <View style={{ gap: space.sm }}>
      <AppText variant="heading">Talked about</AppText>
      <TalkedListBody list={talked.data} />
    </View>
  );
}

function TalkedListBody({ list }: { list: QuestionDto[] | undefined }) {
  // Still loading: show nothing rather than a flash of "Nothing yet".
  if (!list) return null;

  if (list.length === 0) {
    return <AppText variant="caption">Nothing yet. Your conversations will show up here.</AppText>;
  }

  return (
    <Card style={{ gap: space.md }}>
      {list.map((question) => (
        <TalkedRow key={question.entryId} question={question} />
      ))}
    </Card>
  );
}

function TalkedRow({ question }: { question: QuestionDto }) {
  return (
    <View style={styles.row}>
      <Ionicons name="checkmark-circle" size={20} color={colors.teal} />
      <AppText style={{ flex: 1 }}>{question.forMe.text}</AppText>
      {question.resolvedAt ? <AppText variant="caption">{shortDate(question.resolvedAt)}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: space.sm },
});
