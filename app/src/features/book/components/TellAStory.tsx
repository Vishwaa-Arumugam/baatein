import { StyleSheet } from "react-native";
import { useVoiceNote } from "../../calls/hooks/useVoiceNote";
import { VoiceNoteRecorder } from "../../calls/components/VoiceNoteRecorder";
import { space } from "../../../shared/theme";
import { Button } from "../../../shared/ui/Button";
import { Card } from "../../../shared/ui/Card";
import { ErrorNote } from "../../../shared/ui/ErrorNote";
import { AppText } from "../../../shared/ui/AppText";
import { useDictateStory } from "../api";

/** Record a memory; Sarvam Dictate writes it up as a page for the Family Book. */
export function TellAStory({ parentId, name }: { parentId: string; name: string }) {
  const note = useVoiceNote();
  const dictate = useDictateStory(parentId);

  function save() {
    if (!note.uri) return;
    dictate.mutate(note.uri, { onSuccess: () => note.discard() });
  }

  let title = "Add to the book";
  if (dictate.isPending) title = "Writing it up…";

  return (
    <Card style={styles.card}>
      <AppText variant="heading">Tell a story</AppText>
      <AppText variant="caption">Retell something {name} shared, in any language. Baatein writes it up as a page.</AppText>
      <VoiceNoteRecorder note={note} prompt={`What did ${name} tell you?`} optional={false} />
      {dictate.isError ? <ErrorNote message={dictate.error.message} /> : null}
      <Button title={title} kind="secondary" onPress={save} loading={dictate.isPending} disabled={!note.uri} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md },
});
