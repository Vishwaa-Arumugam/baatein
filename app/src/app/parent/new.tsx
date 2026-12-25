import { router } from "expo-router";
import { useCreateParent } from "../../features/parents/api";
import { ParentForm } from "../../features/parents/components/ParentForm";
import { useMe } from "../../features/profile/api";

export default function NewParent() {
  const createParent = useCreateParent();
  const me = useMe();
  return (
    <ParentForm
      initial={{
        name: "",
        phone: "",
        // Most people's parents share their language, so start there.
        language: me.data?.language ?? "hi-IN",
        ritualDay: 0,
        ritualTime: "10:00",
      }}
      submitLabel="Save"
      onSubmit={async (input) => {
        await createParent.mutateAsync(input);
        router.back();
      }}
    />
  );
}
