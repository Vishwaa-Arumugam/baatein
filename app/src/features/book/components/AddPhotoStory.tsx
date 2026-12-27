import * as ImagePicker from "expo-image-picker";
import { StyleSheet } from "react-native";
import { space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Button } from "../../../shared/ui/Button";
import { Card } from "../../../shared/ui/Card";
import { ErrorNote } from "../../../shared/ui/ErrorNote";
import { useAddPhotoStory } from "../api";

/** A photo of Amma's handwritten recipe or an old letter becomes a page, word for word. */
export function AddPhotoStory({ parentId, name }: { parentId: string; name: string }) {
  const addPhoto = useAddPhotoStory(parentId);

  async function pickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.7 });
    if (result.canceled) return;
    const photo = result.assets[0];
    if (photo) addPhoto.mutate(photo.uri);
  }

  let title = "Choose a photo";
  if (addPhoto.isPending) title = "Reading the page…";

  return (
    <Card style={styles.card}>
      <AppText variant="heading">Add a page in {name}'s handwriting</AppText>
      <AppText variant="caption">
        A handwritten recipe, an old letter, a diary page. Baatein reads it, in her language, and keeps it word for word.
      </AppText>
      {addPhoto.isError ? <ErrorNote message={addPhoto.error.message} /> : null}
      <Button title={title} kind="secondary" onPress={() => void pickPhoto()} loading={addPhoto.isPending} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md },
});
