import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator } from "react-native";
import { useParent, useUpdateParent } from "../../../features/parents/api";
import { ParentForm } from "../../../features/parents/components/ParentForm";
import { colors } from "../../../shared/theme";
import { ErrorNote } from "../../../shared/ui/ErrorNote";
import { Screen } from "../../../shared/ui/Screen";

export default function EditParent() {
  const { parentId } = useLocalSearchParams<{ parentId: string }>();
  const parent = useParent(parentId);
  const updateParent = useUpdateParent(parentId);

  if (parent.isPending) return <ActivityIndicator color={colors.coral} style={{ flex: 1 }} />;
  if (parent.isError)
    return (
      <Screen edges={["bottom"]}>
        <ErrorNote message={parent.error.message} />
      </Screen>
    );

  const p = parent.data;
  return (
    <ParentForm
      initial={{
        relation: p.relation,
        name: p.name,
        phone: p.phone.replace(/^\+91/, ""),
        language: p.language,
        ritualDay: p.ritualDay,
        ritualTime: p.ritualTime,
      }}
      submitLabel="Save changes"
      onSubmit={async (input) => {
        await updateParent.mutateAsync(input);
        router.back();
      }}
    />
  );
}
