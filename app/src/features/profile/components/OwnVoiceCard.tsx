import { VOICE_SAMPLE_SECONDS } from "@baatein/contracts";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useVoiceNote } from "../../calls/hooks/useVoiceNote";
import { VoiceNoteRecorder } from "../../calls/components/VoiceNoteRecorder";
import { colors, space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Button } from "../../../shared/ui/Button";
import { Card } from "../../../shared/ui/Card";
import { ConfirmAction } from "../../../shared/ui/ConfirmAction";
import { ErrorNote } from "../../../shared/ui/ErrorNote";
import { useDeleteOwnVoice, useMe, useSaveOwnVoice } from "../api";

/**
 * Content Studio voice cloning, for the user's own voice only: questions in the parent's
 * language play in your voice, so you hear yourself say it before you say it to them.
 */
export function OwnVoiceCard() {
  const me = useMe();
  if (me.data?.hasOwnVoice) return <VoiceSaved />;
  return <SaveVoice />;
}

function SaveVoice() {
  const note = useVoiceNote();
  const save = useSaveOwnVoice();
  const [consent, setConsent] = useState(false);

  let title = "Save my voice";
  if (save.isPending) title = "Saving…";

  function saveVoice() {
    if (!note.uri) return;
    save.mutate(note.uri, { onSuccess: note.discard });
  }

  return (
    <Card style={styles.card}>
      <AppText variant="heading">Hear it in your own voice</AppText>
      <AppText variant="caption">
        Record about {VOICE_SAMPLE_SECONDS} seconds of yourself talking, about anything, in any language. After that,
        the question in Amma's language plays in your voice. You hear yourself say it, then you say it to her.
      </AppText>
      <VoiceNoteRecorder note={note} prompt="Talk for about 15 seconds" optional={false} />
      <ConsentBox checked={consent} onToggle={() => setConsent(!consent)} />
      {save.isError ? <ErrorNote message={save.error.message} /> : null}
      <Button
        title={title}
        kind="secondary"
        onPress={saveVoice}
        loading={save.isPending}
        disabled={!note.uri || !consent}
      />
    </Card>
  );
}

function VoiceSaved() {
  const remove = useDeleteOwnVoice();
  return (
    <Card style={styles.card}>
      <AppText variant="heading">Your voice is saved</AppText>
      <AppText variant="caption">Questions in your parents' languages now play in your voice. Only you can hear them.</AppText>
      <ConfirmAction
        kind="ghost"
        label="Delete my voice"
        warning="This deletes your saved voice from Baatein and from Sarvam. Questions go back to the standard voice."
        confirmLabel="Yes, delete it"
        onConfirm={() => remove.mutate()}
        loading={remove.isPending}
      />
    </Card>
  );
}

function ConsentBox({ checked, onToggle }: { checked: boolean; onToggle: () => void }) {
  let icon: "checkbox" | "square-outline" = "square-outline";
  if (checked) icon = "checkbox";

  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={onToggle} style={styles.consent}>
      <Ionicons name={icon} size={24} color={colors.teal} />
      <View style={{ flex: 1 }}>
        <AppText>This is my own voice, and I'm happy for Baatein to use it to read questions to me.</AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md },
  consent: { flexDirection: "row", gap: space.sm, alignItems: "flex-start" },
});
