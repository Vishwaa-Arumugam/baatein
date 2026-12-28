import { useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useKahaaniInvite } from "../../features/kahaani/api";
import { KahaaniTalk } from "../../features/kahaani/components/KahaaniTalk";
import { colors } from "../../shared/theme";
import { ErrorScreen, LoadingScreen } from "../../shared/ui/QueryStates";

/** Opened by a parent from a Kahaani link: talk to Baatein's story agent. */
export default function KahaaniPage() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const invite = useKahaaniInvite(token);

  if (invite.isPending) return <LoadingScreen />;
  if (invite.isError) return <ErrorScreen message={invite.error.message} />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream }}>
      <KahaaniTalk token={token} invite={invite.data} />
    </SafeAreaView>
  );
}
