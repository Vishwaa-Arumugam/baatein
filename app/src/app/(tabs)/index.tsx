import { router } from "expo-router";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useParents } from "../../features/parents/api";
import { EmptyParents } from "../../features/parents/components/EmptyParents";
import { ParentCard } from "../../features/parents/components/ParentCard";
import { useMe } from "../../features/profile/api";
import { colors, space } from "../../shared/theme";
import { AppText } from "../../shared/ui/AppText";
import { Button } from "../../shared/ui/Button";
import { ErrorNote } from "../../shared/ui/ErrorNote";

export default function Home() {
  const me = useMe();
  const parents = useParents();
  const list = parents.data ?? [];

  let greeting = "Namaste";
  if (me.data) greeting = `Namaste, ${me.data.name}`;

  let addLabel = "Add a parent";
  if (list.length > 0) addLabel = "Add another";

  const refresh = (
    <RefreshControl refreshing={parents.isRefetching} onRefresh={() => void parents.refetch()} tintColor={colors.coral} />
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content} refreshControl={refresh}>
        <View style={{ gap: space.xs }}>
          <AppText variant="title">{greeting}</AppText>
          <AppText style={styles.subtitle}>Who will you call this week?</AppText>
        </View>

        {parents.isPending ? <ActivityIndicator color={colors.coral} style={{ marginTop: space.xxl }} /> : null}
        {parents.isError ? <ErrorNote message={parents.error.message} /> : null}
        {parents.isSuccess && list.length === 0 ? <EmptyParents /> : null}

        <View style={{ gap: space.md }}>
          {list.map((parent) => (
            <ParentCard key={parent.id} parent={parent} />
          ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button title={addLabel} onPress={() => router.push("/parent/new")} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  content: { padding: space.xl, gap: space.xl },
  subtitle: { color: colors.inkMuted, fontSize: 17 },
  footer: { paddingHorizontal: space.xl, paddingVertical: space.md },
});
