import { StyleSheet, View } from "react-native";
import { API_URL } from "../../../shared/api/baseUrl";
import { useServerHealth } from "../../../shared/api/health";
import { colors, space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Card } from "../../../shared/ui/Card";

/** Shows whether the phone can reach the server and database. Handy when Wi-Fi is the problem. */
export function ConnectionCard() {
  const health = useServerHealth();
  const connected = health.data?.ok === true;

  let statusText = "Can't reach the server";
  if (health.isPending) statusText = "Checking…";
  if (connected) statusText = "Server and database connected";

  let dotColor: string = colors.error;
  if (connected) dotColor = colors.teal;

  return (
    <Card style={styles.card}>
      <AppText variant="heading">Connection</AppText>
      <View style={styles.statusRow}>
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
        <AppText>{statusText}</AppText>
      </View>
      <AppText variant="caption">{API_URL}</AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.lg },
  statusRow: { flexDirection: "row", alignItems: "center", gap: space.sm },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
