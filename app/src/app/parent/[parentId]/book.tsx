import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { useStories } from "../../../features/book/api";
import { AddPhotoStory } from "../../../features/book/components/AddPhotoStory";
import { BookCard } from "../../../features/book/components/BookCard";
import { StoryCard } from "../../../features/book/components/StoryCard";
import { TellAStory } from "../../../features/book/components/TellAStory";
import { useParent } from "../../../features/parents/api";
import { space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { ErrorScreen, LoadingScreen } from "../../../shared/ui/QueryStates";
import { Screen } from "../../../shared/ui/Screen";

/** The stories a parent has shared: kept from calls, or told by you, made into a book. */
export default function FamilyBook() {
  const { parentId } = useLocalSearchParams<{ parentId: string }>();
  const parent = useParent(parentId);
  const stories = useStories(parentId);

  if (parent.isPending || stories.isPending) return <LoadingScreen />;
  if (parent.isError) return <ErrorScreen message={parent.error.message} />;
  if (stories.isError) return <ErrorScreen message={stories.error.message} />;

  const name = parent.data.name;
  const list = stories.data;

  return (
    <Screen edges={["bottom"]}>
      <View style={{ gap: space.xs }}>
        <AppText variant="title">{name}'s Family Book</AppText>
        <AppText style={{ fontSize: 17 }}>Stories {name} has shared with you, one call at a time.</AppText>
      </View>

      <BookCard parentId={parentId} name={name} storyCount={list.length} />
      <TellAStory parentId={parentId} name={name} />
      <AddPhotoStory parentId={parentId} name={name} />

      {list.length === 0 ? (
        <AppText variant="caption">No stories yet. They'll appear here after your calls, or when you tell one.</AppText>
      ) : null}
      {list.map((story) => (
        <StoryCard key={story.id} story={story} />
      ))}
    </Screen>
  );
}
