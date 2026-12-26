import type { FamilyBookDto } from "@baatein/contracts";
import { Linking, StyleSheet, View } from "react-native";
import { API_URL } from "../../../shared/api/baseUrl";
import { languageLabel } from "../../../shared/format";
import { colors, space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Button } from "../../../shared/ui/Button";
import { Card } from "../../../shared/ui/Card";
import { ErrorNote } from "../../../shared/ui/ErrorNote";
import { useFamilyBook, useMakeBook } from "../api";

type Props = { parentId: string; name: string; storyCount: number };

/** Make the book, and open it in your language and theirs (translated by Sarvam Document AI). */
export function BookCard({ parentId, name, storyCount }: Props) {
  const book = useFamilyBook(parentId);
  const make = useMakeBook(parentId);
  const latest = book.data?.book ?? null;

  if (storyCount === 0) return null;

  let makeTitle = "Make the book";
  if (latest) makeTitle = "Update the book";

  return (
    <Card style={styles.card}>
      <AppText variant="heading">{name}'s book</AppText>
      <AppText variant="caption">
        All {storyCount} {storyCount === 1 ? "story" : "stories"} as one book, in your language and in {name}'s, to share with
        the family.
      </AppText>
      {latest ? <BookStatus book={latest} /> : null}
      {make.isError ? <ErrorNote message={make.error.message} /> : null}
      <Button
        title={makeTitle}
        onPress={() => make.mutate()}
        loading={make.isPending}
        disabled={latest?.status === "translating"}
      />
    </Card>
  );
}

function BookStatus({ book }: { book: FamilyBookDto }) {
  return (
    <View style={styles.status}>
      <OpenButton label={`Open in ${languageLabel(book.original.language)}`} url={book.original.url} />
      {book.translated ? (
        <OpenButton label={`Open in ${languageLabel(book.translated.language)}`} url={book.translated.url} />
      ) : null}
      {book.translatingTo ? (
        <AppText style={styles.working}>
          Translating into {languageLabel(book.translatingTo)} with Sarvam Document AI. This takes a minute…
        </AppText>
      ) : null}
      {book.status === "failed" ? <ErrorNote message="The translation didn't finish. Try updating the book." /> : null}
    </View>
  );
}

function OpenButton({ label, url }: { label: string; url: string }) {
  return <Button title={label} kind="ghost" onPress={() => void Linking.openURL(`${API_URL}${url}`)} style={styles.open} />;
}

const styles = StyleSheet.create({
  card: { gap: space.md, borderColor: colors.coralSoft, borderWidth: 2 },
  status: { gap: space.xs },
  open: { alignSelf: "flex-start", paddingHorizontal: 0, minHeight: 40 },
  working: { color: colors.teal, fontSize: 14 },
});
