import { ActivityIndicator } from "react-native";
import { colors } from "../theme";
import { ErrorNote } from "./ErrorNote";
import { Screen } from "./Screen";

/** Full-screen spinner while a screen's data loads. */
export function LoadingScreen() {
  return <ActivityIndicator color={colors.coral} style={{ flex: 1 }} />;
}

/** Full-screen error when a screen's data can't load. */
export function ErrorScreen({ message }: { message: string }) {
  return (
    <Screen edges={["bottom"]}>
      <ErrorNote message={message} />
    </Screen>
  );
}
