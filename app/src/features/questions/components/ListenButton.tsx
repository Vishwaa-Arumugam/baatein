import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { API_URL } from "../../../shared/api/baseUrl";
import { colors, fonts, radius, space, touch } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { useQuestionAudio } from "../api";
import type { ClipPlayer } from "../hooks/useClipPlayer";

type Props = {
  player: ClipPlayer;
  parentId: string;
  entryId: string;
  target: "me" | "parent";
  label: string;
};

/** Plays the question aloud with Sarvam's Bulbul voice. */
export function ListenButton({ player, parentId, entryId, target, label }: Props) {
  const audio = useQuestionAudio(parentId);
  const [clipUrl, setClipUrl] = useState<string | null>(null);
  const playing = player.isPlaying(clipUrl);

  function fetchAndPlay() {
    audio.mutate(
      { entryId, target },
      {
        onSuccess: ({ url }) => {
          const fullUrl = `${API_URL}${url}`;
          setClipUrl(fullUrl);
          player.play(fullUrl);
        },
      },
    );
  }

  function onPress() {
    if (playing) player.pause();
    else fetchAndPlay();
  }

  return (
    <View style={{ gap: space.xs }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        disabled={audio.isPending}
        style={({ pressed }) => [styles.button, pressed && { backgroundColor: colors.tealSoft }]}
      >
        <ButtonIcon loading={audio.isPending} playing={playing} />
        <AppText style={styles.text}>{buttonText(label, audio.isPending, playing)}</AppText>
      </Pressable>
      {audio.isError ? <AppText style={styles.error}>{audio.error.message}</AppText> : null}
    </View>
  );
}

function ButtonIcon({ loading, playing }: { loading: boolean; playing: boolean }) {
  if (loading) return <ActivityIndicator color={colors.teal} size="small" />;
  if (playing) return <Ionicons name="pause" size={20} color={colors.teal} />;
  return <Ionicons name="volume-high" size={20} color={colors.teal} />;
}

function buttonText(label: string, loading: boolean, playing: boolean): string {
  if (loading) return "Getting voice…";
  if (playing) return "Pause";
  return label;
}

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
