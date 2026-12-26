import { OwnVoiceCard } from "../../features/profile/components/OwnVoiceCard";
import { ProfileSection } from "../../features/profile/components/ProfileSection";
import { useMe } from "../../features/profile/api";
import { ConnectionCard } from "../../features/settings/components/ConnectionCard";
import { StartOverCard } from "../../features/settings/components/StartOverCard";
import { AppText } from "../../shared/ui/AppText";
import { ErrorNote } from "../../shared/ui/ErrorNote";
import { LoadingScreen } from "../../shared/ui/QueryStates";
import { Screen } from "../../shared/ui/Screen";

export default function Settings() {
  const me = useMe();
  if (me.isPending) return <LoadingScreen />;

  return (
    <Screen edges={["top"]}>
      <AppText variant="title">Settings</AppText>
      {me.isError ? <ErrorNote message={me.error.message} /> : null}
      {/* key: a different account gets a fresh form. */}
      {me.data ? <ProfileSection key={me.data.id} me={me.data} /> : null}
      <OwnVoiceCard />
      <ConnectionCard />
      <StartOverCard />
    </Screen>
  );
}
