import { LEVELS } from "@baatein/contracts";
import { useAudioPlayer } from "expo-audio";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { colors, fonts, space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Button } from "../../../shared/ui/Button";
import { Card } from "../../../shared/ui/Card";
import { ErrorNote } from "../../../shared/ui/ErrorNote";
import { languageLabel } from "../../../shared/format";
import { useAnswerQuestion, useCurrentQuestion } from "../api";
import { ListenButton } from "./ListenButton";

export function QuestionCard({ parentId, parentName }: { parentId: string; parentName: string }) {
  const current = useCurrentQuestion(parentId);
  const answer = useAnswerQuestion(parentId);
  // One player for the card, so starting one clip stops the other.
  const player = useAudioPlayer();

  if (current.isPending)
    return (
      <Card style={styles.card}>
        <ActivityIndicator color={colors.coral} />
      </Card>
    );
  if (current.isError) return <ErrorNote message={current.error.message} />;

  const { question, progress } = current.data;
  if (!question)
    return (
      <Card style={styles.card}>
        <AppText variant="heading">You've talked through every question 🎉</AppText>
        <AppText style={{ color: colors.inkMuted }}>New questions are on the way.</AppText>
      </Card>
    );

  const levelName = LEVELS.find((l) => l.level === question.level)?.name ?? "";
  const busy = answer.isPending ? answer.variables?.action : undefined;
  const act = (action: "talked" | "skip") => answer.mutate({ entryId: question.entryId, action });

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <AppText style={styles.eyebrow}>THIS WEEK'S QUESTION</AppText>
        <LevelDots level={question.level} />
      </View>
      <AppText variant="caption">
        Level {question.level} · {levelName}
      </AppText>

      <View style={{ gap: space.sm }}>
        <AppText variant="caption">Ask {parentName}:</AppText>
        <AppText style={styles.question}>{question.forMe.text}</AppText>
        <ListenButton player={player} parentId={parentId} entryId={question.entryId} target="me" label="Listen" />
      </View>

      {question.forParent ? (
        <View style={styles.parentVersion}>
          <AppText variant="caption">
            In {parentName}'s language · {languageLabel(question.forParent.language)}
            {question.forParent.translated ? "" : " (translation unavailable, showing English)"}
          </AppText>
          <AppText style={styles.parentText}>{question.forParent.text}</AppText>
          <ListenButton
            player={player}
            parentId={parentId}
            entryId={question.entryId}
            target="parent"
            label={`Hear it in ${languageLabel(question.forParent.language)}`}
          />
        </View>
      ) : null}

      {answer.isError ? <ErrorNote message={answer.error.message} /> : null}

      <View style={{ gap: space.xs }}>
        <Button title="We talked about it ✓" onPress={() => act("talked")} loading={busy === "talked"} disabled={!!busy} />
        <Button title="Try another" kind="ghost" onPress={() => act("skip")} loading={busy === "skip"} disabled={!!busy} />
      </View>

      <AppText variant="caption" style={{ textAlign: "center" }}>
        {progress.talksToNextLevel === null
          ? "Every level is unlocked"
          : `${progress.talksToNextLevel} more ${progress.talksToNextLevel === 1 ? "conversation" : "conversations"} to unlock Level ${progress.unlockedLevel + 1}`}
      </AppText>
    </Card>
  );
}

function LevelDots({ level }: { level: number }) {
  return (
    <View style={styles.dots} accessibilityLabel={`Level ${level} of ${LEVELS.length}`}>
      {LEVELS.map((l) => (
        <View key={l.level} style={[styles.dot, l.level <= level && styles.dotOn]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md, borderColor: colors.coralSoft, borderWidth: 2 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  eyebrow: { fontFamily: fonts.extrabold, fontSize: 12, letterSpacing: 1, color: colors.coralDeep },
  question: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 30 },
  parentVersion: { gap: space.sm, backgroundColor: colors.tealSoft, borderRadius: 16, padding: space.md },
  parentText: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 28 },
  dots: { flexDirection: "row", gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.line },
  dotOn: { backgroundColor: colors.coral },
});
