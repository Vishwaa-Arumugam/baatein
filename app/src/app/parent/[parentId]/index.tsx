import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, View } from "react-native";
import { FamilyBookLink } from "../../../features/book/components/FamilyBookLink";
import { PendingCheckIn } from "../../../features/calls/components/PendingCheckIn";
import { KahaaniCard } from "../../../features/kahaani/components/KahaaniCard";
import { useDeleteParent, useParent } from "../../../features/parents/api";
import { ParentDetailsCard } from "../../../features/parents/components/ParentDetailsCard";
import { QuestionCard } from "../../../features/questions/components/QuestionCard";
import { TalkedList } from "../../../features/questions/components/TalkedList";
import { space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Avatar } from "../../../shared/ui/Avatar";
import { ConfirmAction } from "../../../shared/ui/ConfirmAction";
import { ErrorNote } from "../../../shared/ui/ErrorNote";
import { ErrorScreen, LoadingScreen } from "../../../shared/ui/QueryStates";
import { Screen } from "../../../shared/ui/Screen";

export default function ParentPage() {
  const { parentId } = useLocalSearchParams<{ parentId: string }>();
  const parent = useParent(parentId);
  const deleteParent = useDeleteParent(parentId);

  if (parent.isPending) return <LoadingScreen />;
  if (parent.isError) return <ErrorScreen message={parent.error.message} />;

  const p = parent.data;
  const remove = () => deleteParent.mutate(undefined, { onSuccess: goBackHome });

  return (
    <Screen edges={["bottom"]}>
      <View style={styles.hero}>
        <Avatar name={p.name} size={72} />
        <AppText variant="title">{p.name}</AppText>
        <AppText variant="caption">{p.relation}</AppText>
      </View>

      <PendingCheckIn parentId={p.id} parentName={p.name} />
      <QuestionCard parentId={p.id} parentName={p.name} />
      <FamilyBookLink parentId={p.id} name={p.name} />
      <KahaaniCard parentId={p.id} name={p.name} />
      <ParentDetailsCard parent={p} />
      <TalkedList parentId={p.id} />

      {deleteParent.isError ? <ErrorNote message={deleteParent.error.message} /> : null}
      <ConfirmAction
        kind="ghost"
        label={`Remove ${p.name}`}
        warning={`Remove ${p.name} from Baatein? Their details and conversation history will be deleted. This can't be undone.`}
        confirmLabel={`Yes, remove ${p.name}`}
        cancelLabel="Keep"
        onConfirm={remove}
        loading={deleteParent.isPending}
      />
    </Screen>
  );
}

function goBackHome() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

const styles = StyleSheet.create({
  hero: { alignItems: "center", gap: space.xs, paddingTop: space.sm },
});
