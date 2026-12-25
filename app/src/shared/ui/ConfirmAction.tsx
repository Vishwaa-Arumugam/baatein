import { useState } from "react";
import { View } from "react-native";
import { space } from "../theme";
import { AppText } from "./AppText";
import { Button } from "./Button";
import { Card } from "./Card";

type Props = {
  /** The first button, e.g. "Remove Amma". */
  label: string;
  /** What happens if they confirm, e.g. "Their details will be deleted." */
  warning: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  loading?: boolean;
  kind?: "danger" | "ghost";
};

/** A button that asks "are you sure?" before doing something that can't be undone. */
export function ConfirmAction({ label, warning, confirmLabel, cancelLabel = "Cancel", onConfirm, loading, kind = "danger" }: Props) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return <Button title={label} kind={kind} onPress={() => setAsking(true)} />;
  }

  return (
    <Card style={{ gap: space.md }}>
      <AppText>{warning}</AppText>
      <View style={{ gap: space.sm }}>
        <Button title={confirmLabel} kind="danger" onPress={onConfirm} loading={loading} />
        <Button title={cancelLabel} kind="ghost" onPress={() => setAsking(false)} />
      </View>
    </Card>
  );
}
