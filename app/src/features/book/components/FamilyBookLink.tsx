import { router } from "expo-router";
import { Button } from "../../../shared/ui/Button";
import { useStories } from "../api";

/** On a parent's page: the way into their Family Book. */
export function FamilyBookLink({ parentId, name }: { parentId: string; name: string }) {
  const stories = useStories(parentId);
  const count = stories.data?.length ?? 0;

  let title = `${name}'s Family Book`;
  if (count > 0) title = `${name}'s Family Book · ${count}`;

  return <Button title={title} kind="secondary" onPress={() => router.push(`/parent/${parentId}/book`)} />;
}
