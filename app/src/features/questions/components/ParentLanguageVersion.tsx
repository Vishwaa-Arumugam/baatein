import type { LocalizedText } from "@baatein/contracts";
import { StyleSheet, View } from "react-native";
import { languageLabel } from "../../../shared/format";
import { colors, fonts, radius, space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { useMe } from "../../profile/api";
import type { ClipPlayer } from "../hooks/useClipPlayer";
import { ListenButton } from "./ListenButton";

type Props = {
  text: LocalizedText;
  parentName: string;
  parentId: string;
  entryId: string;
  player: ClipPlayer;
};

/** The question in the parent's language, so you know how to say it to them. */
export function ParentLanguageVersion({ text, parentName, parentId, entryId, player }: Props) {
  const language = languageLabel(text.language);
  const me = useMe();

  let listenLabel = `Hear it in ${language}`;
  if (me.data?.hasOwnVoice) listenLabel = `Hear it in ${language}, in your voice`;

  let note = "";
  if (!text.translated) note = " (translation unavailable, showing English)";

  return (
    <View style={styles.box}>
      <AppText variant="caption">
        In {parentName}'s language · {language}
        {note}
      </AppText>
      <AppText style={styles.text}>{text.text}</AppText>
      <ListenButton
        player={player}
        parentId={parentId}
        entryId={entryId}
        target="parent"
        label={listenLabel}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.sm, backgroundColor: colors.tealSoft, borderRadius: radius.md, padding: space.md },
  text: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 28 },
});
