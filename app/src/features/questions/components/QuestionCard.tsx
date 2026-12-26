import type { LadderProgress, QuestionDto } from "@baatein/contracts";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { colors, fonts, space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Card } from "../../../shared/ui/Card";
import { ErrorNote } from "../../../shared/ui/ErrorNote";
import { useCurrentQuestion } from "../api";
import { useClipPlayer } from "../hooks/useClipPlayer";
import { levelName, progressText } from "../progress";
import { LevelDots } from "./LevelDots";
import { ListenButton } from "./ListenButton";
import { ParentLanguageVersion } from "./ParentLanguageVersion";
import { QuestionActions } from "./QuestionActions";

type Props = { parentId: string; parentName: string };

/** "This week's question" on a parent's page. */
export function QuestionCard({ parentId, parentName }: Props) {
  const current = useCurrentQuestion(parentId);

  if (current.isPending) {
    return (
      <Card style={styles.card}>
        <ActivityIndicator color={colors.coral} />
      </Card>
    );
  }
  if (current.isError) return <ErrorNote message={current.error.message} />;
  const { question, progress } = current.data;
  if (!question) return <AllQuestionsDone />;

  return <QuestionContent question={question} progress={progress} parentId={parentId} parentName={parentName} />;
}

type ContentProps = Props & { question: QuestionDto; progress: LadderProgress };

function QuestionContent({ question, progress, parentId, parentName }: ContentProps) {
  const player = useClipPlayer();

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <AppText style={styles.eyebrow}>THIS WEEK'S QUESTION</AppText>
        <LevelDots level={question.level} />
      </View>
      <AppText variant="caption">
        Level {question.level} · {levelName(question.level)}
      </AppText>
      {question.because ? (
        <AppText style={styles.because}>Picked because, last time: “{shorten(question.because)}”</AppText>
      ) : null}

      <View style={{ gap: space.sm }}>
        <AppText variant="caption">Ask {parentName}:</AppText>
        <AppText style={styles.question}>{question.forMe.text}</AppText>
        <ListenButton player={player} parentId={parentId} entryId={question.entryId} target="me" label="Listen" />
      </View>

      {question.forParent ? (
        <ParentLanguageVersion
          text={question.forParent}
          parentName={parentName}
          parentId={parentId}
          entryId={question.entryId}
          player={player}
        />
      ) : null}

      <QuestionActions parentId={parentId} parentName={parentName} entryId={question.entryId} />

      <AppText variant="caption" style={{ textAlign: "center" }}>
        {progressText(progress)}
      </AppText>
    </Card>
  );
}

/** Keeps the "because" line to a glance. */
function shorten(text: string): string {
  const LIMIT = 90;
  if (text.length <= LIMIT) return text;
  return `${text.slice(0, LIMIT).trimEnd()}…`;
}

function AllQuestionsDone() {
  return (
    <Card style={styles.card}>
      <AppText variant="heading">You've talked through every question 🎉</AppText>
      <AppText style={{ color: colors.inkMuted }}>New questions are on the way.</AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md, borderColor: colors.coralSoft, borderWidth: 2 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  eyebrow: { fontFamily: fonts.extrabold, fontSize: 12, letterSpacing: 1, color: colors.coralDeep },
  question: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 30 },
  because: { color: colors.teal, fontSize: 14, lineHeight: 20 },
});
