import { StyleSheet } from "react-native";
import { useSession } from "../../../shared/session/SessionProvider";
import { space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Card } from "../../../shared/ui/Card";
import { ConfirmAction } from "../../../shared/ui/ConfirmAction";

/** Forgets the login on this phone. */
export function StartOverCard() {
  const { signOut } = useSession();

  return (
    <Card style={styles.card}>
      <AppText variant="heading">Start over</AppText>
      <AppText variant="caption">
        This forgets your profile on this phone. There's no password, so you won't be able to get it back.
      </AppText>
      <ConfirmAction
        label="Start over on this phone"
        warning="Are you sure? Your profile and parents on this phone will be forgotten."
        confirmLabel="Yes, start over"
        onConfirm={() => void signOut()}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.lg },
});
