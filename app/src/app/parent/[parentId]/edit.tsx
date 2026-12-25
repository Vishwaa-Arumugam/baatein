import type { ParentDto } from "@baatein/contracts";
import { router, useLocalSearchParams } from "expo-router";
import { useParent, useUpdateParent } from "../../../features/parents/api";
import { ParentForm, type ParentFormValues } from "../../../features/parents/components/ParentForm";
import { ErrorScreen, LoadingScreen } from "../../../shared/ui/QueryStates";

export default function EditParent() {
  const { parentId } = useLocalSearchParams<{ parentId: string }>();
  const parent = useParent(parentId);
  const updateParent = useUpdateParent(parentId);

  if (parent.isPending) return <LoadingScreen />;
  if (parent.isError) return <ErrorScreen message={parent.error.message} />;

  return (
    <ParentForm
      initial={toFormValues(parent.data)}
      submitLabel="Save changes"
      onSubmit={async (input) => {
        await updateParent.mutateAsync(input);
        router.back();
      }}
    />
  );
}

function toFormValues(parent: ParentDto): ParentFormValues {
  return {
    relation: parent.relation,
    name: parent.name,
    // The form shows "+91" separately, so only the 10 digits go in the box.
    phone: parent.phone.replace(/^\+91/, ""),
    language: parent.language,
    ritualDay: parent.ritualDay,
    ritualTime: parent.ritualTime,
  };
}
