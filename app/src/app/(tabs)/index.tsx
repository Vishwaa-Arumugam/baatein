import { router } from "expo-router";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useParents } from "../../features/parents/api";
import { ParentCard } from "../../features/parents/components/ParentCard";
import { useMe } from "../../features/profile/api";
import { colors, space } from "../../shared/theme";
import { AppText } from "../../shared/ui/AppText";
import { Button } from "../../shared/ui/Button";
import { Card } from "../../shared/ui/Card";
import { ErrorNote } from "../../shared/ui/ErrorNote";

export default function Home() {
  const me = useMe();
  const parents = useParents();
  const list = parents.data ?? [];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={parents.isRefetching}
            onRefresh={() => void parents.refetch()}
            tintColor={colors.coral}
          />
        }
      >
        <View style={{ gap: space.xs }}>
          <AppText variant="title">Namaste{me.data ? `, ${me.data.name}` : ""}</AppText>
          <AppText style={{ color: colors.inkMuted, fontSize: 17 }}>Who will you call this week?</AppText>
        </View>

        {parents.isPending ? <ActivityIndicator color={colors.coral} style={{ marginTop: space.xxl }} /> : null}
        {parents.isError ? <ErrorNote message={parents.error.message} /> : null}

        {parents.isSuccess && list.length === 0 ? (
          <Card style={styles.empty}>
            <View style={styles.sun} />
            <AppText variant="heading">Start with one person</AppText>
            <AppText style={{ color: colors.inkMuted }}>
              Add Amma, Appa or whoever you'd like to call more. We'll help you keep a small weekly ritual.
            </AppText>
          </Card>
        ) : null}

        <View style={{ gap: space.md }}>
          {list.map((p) => (
            <ParentCard key={p.id} parent={p} />
          ))}
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Button title={list.length ? "Add another" : "Add a parent"} onPress={() => router.push("/parent/new")} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  content: { padding: space.xl, gap: space.xl },
  empty: { gap: space.sm, overflow: "hidden", paddingVertical: space.xl },
  sun: {
    position: "absolute",
    top: -40,
    right: -40,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.coralSoft,
  },
  footer: { paddingHorizontal: space.xl, paddingVertical: space.md },
});
