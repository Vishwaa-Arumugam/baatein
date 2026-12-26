import { VOICE_NOTE_MAX_SECONDS } from "@baatein/contracts";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";
import { colors, fonts, radius, space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Button } from "../../../shared/ui/Button";
import type { useVoiceNote } from "../hooks/useVoiceNote";

type Props = { note: ReturnType<typeof useVoiceNote>; prompt: string; optional?: boolean };

/** Record → stop → (re-record). The note itself is handled by useVoiceNote. */
export function VoiceNoteRecorder({ note, prompt, optional = true }: Props) {
  let hint = `Up to ${VOICE_NOTE_MAX_SECONDS} seconds · any language`;
  if (optional) hint = `Optional · ${hint.toLowerCase()}`;

  return (
    <View style={styles.box}>
      <AppText variant="label">{prompt}</AppText>
      <AppText variant="caption">{hint}</AppText>
      <RecorderBody note={note} />
      {note.error ? <AppText style={styles.error}>{note.error}</AppText> : null}
    </View>
  );
}

function RecorderBody({ note }: { note: Props["note"] }) {
  if (note.state === "recording") {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel="Stop recording" onPress={() => void note.stop()} style={styles.row}>
        <View style={[styles.mic, styles.micLive]}>
          <Ionicons name="stop" size={22} color={colors.white} />
        </View>
        <AppText style={styles.status}>
          Recording… {note.seconds}s / {VOICE_NOTE_MAX_SECONDS}s
        </AppText>
      </Pressable>
    );
  }

  if (note.state === "recorded") {
    return (
      <View style={styles.row}>
        <Ionicons name="checkmark-circle" size={28} color={colors.teal} />
        <AppText style={[styles.status, { flex: 1 }]}>Voice note ready</AppText>
        <Button title="Re-record" kind="ghost" onPress={note.discard} style={styles.small} />
      </View>
    );
  }

  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Start recording" onPress={() => void note.start()} style={styles.row}>
      <View style={styles.mic}>
        <Ionicons name="mic" size={22} color={colors.white} />
      </View>
      <AppText style={styles.status}>Tap to record</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.sm, backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: space.lg },
  row: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 56 },
  mic: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.teal, alignItems: "center", justifyContent: "center" },
  micLive: { backgroundColor: colors.error },
  status: { fontFamily: fonts.semibold, fontSize: 16 },
  small: { minHeight: 40, paddingHorizontal: space.md },
  error: { color: colors.error, fontSize: 13 },
});
