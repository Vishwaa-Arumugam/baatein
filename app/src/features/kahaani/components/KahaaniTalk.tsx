import type { KahaaniInviteDto } from "@baatein/contracts";
import { StyleSheet, View } from "react-native";
import { fonts, space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";

type Props = { token: string; invite: KahaaniInviteDto };

/**
 * Kahaani links are opened in a phone's browser (KahaaniTalk.web.tsx). The Sarvam voice SDK's
 * React Native audio needs a native module that Expo Go doesn't have, so the app points there.
 */
export function KahaaniTalk({ invite }: Props) {
  return (
    <View style={styles.center}>
      <AppText style={styles.invite}>{invite.invite}</AppText>
      <AppText variant="caption">Open this link in your phone's browser to talk.</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.xl, padding: space.xl },
  invite: { fontSize: 22, lineHeight: 34, textAlign: "center", fontFamily: fonts.semibold },
});
