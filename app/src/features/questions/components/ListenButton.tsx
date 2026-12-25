import { Ionicons } from "@expo/vector-icons";
import { useAudioPlayerStatus, type AudioPlayer } from "expo-audio";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { API_URL } from "../../../shared/api/baseUrl";
import { colors, fonts, radius, space, touch } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { useQuestionAudio } from "../api";

type Props = {
  player: AudioPlayer;
  parentId: string;
  entryId: string;
  target: "me" | "parent";
  label: string;
};

/** Plays the question aloud with Sarvam's Bulbul voice. Several buttons can share one player. */
export function ListenButton({ player, parentId, entryId, target, label }: Props) {
  const audio = useQuestionAudio(parentId);
  const status = useAudioPlayerStatus(player);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const playing = status.playing && loadedUrl !== null && loadedClip.get(player) === loadedUrl;

  const play = () =>
    audio.mutate(
      { entryId, target },
      {
        onSuccess: ({ url }) => {
          const full = `${API_URL}${url}`;
          if (loadedClip.get(player) !== full) {
            player.replace({ uri: full });
            loadedClip.set(player, full);
          } else {
            void player.seekTo(0);
          }
          setLoadedUrl(full);
          player.play();
        },
      },
    );

  return (
    <View style={{ gap: space.xs }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={playing ? () => player.pause() : play}
        disabled={audio.isPending}
        style={({ pressed }) => [styles.button, pressed && { backgroundColor: colors.tealSoft }]}
      >
        {audio.isPending ? (
          <ActivityIndicator color={colors.teal} size="small" />
        ) : (
          <Ionicons name={playing ? "pause" : "volume-high"} size={20} color={colors.teal} />
        )}
        <AppText style={styles.text}>{audio.isPending ? "Getting voice…" : playing ? "Pause" : label}</AppText>
      </Pressable>
      {audio.isError ? <AppText style={styles.error}>{audio.error.message}</AppText> : null}
    </View>
  );
}

// Which clip each player holds, so pressing Listen again replays instead of downloading again.
const loadedClip = new WeakMap<AudioPlayer, string>();

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: space.sm,
    minHeight: touch - 4,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.teal,
  },
  text: { fontFamily: fonts.bold, color: colors.teal, fontSize: 15 },
  error: { color: colors.error, fontSize: 13 },
});
