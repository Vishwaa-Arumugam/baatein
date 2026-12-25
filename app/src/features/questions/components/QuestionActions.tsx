import { router } from "expo-router";
import { View } from "react-native";
import { space } from "../../../shared/theme";
import { Button } from "../../../shared/ui/Button";
import { ErrorNote } from "../../../shared/ui/ErrorNote";
import { useAnswerQuestion } from "../api";

type Action = "talked" | "skip";

type Props = { parentId: string; parentName: string; entryId: string };

/** "Call Amma" first; "We talked about it" for calls made without the app; "Try another". */
export function QuestionActions({ parentId, parentName, entryId }: Props) {
  const answer = useAnswerQuestion(parentId);

  // Which button is waiting for the server, if any. Both are disabled meanwhile.
  let busyAction: Action | null = null;
  if (answer.isPending && answer.variables) busyAction = answer.variables.action;
  const busy = busyAction !== null;

  const act = (action: Action) => answer.mutate({ entryId, action });

  return (
    <View style={{ gap: space.xs }}>
      {answer.isError ? <ErrorNote message={answer.error.message} /> : null}
      <Button title={`Call ${parentName}`} onPress={() => router.push(`/parent/${parentId}/call`)} disabled={busy} />
      <Button
        title="We talked about it ✓"
        kind="secondary"
        onPress={() => act("talked")}
        loading={busyAction === "talked"}
        disabled={busy}
      />
      <Button
        title="Try another"
        kind="ghost"
        onPress={() => act("skip")}
        loading={busyAction === "skip"}
        disabled={busy}
      />
    </View>
  );
}
