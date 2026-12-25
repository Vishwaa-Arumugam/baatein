import { SCALE_MAX, SCALE_MIN } from "@baatein/contracts";
import { View } from "react-native";
import { space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { ChipGroup } from "../../../shared/ui/ChipGroup";

const NUMBERS: { value: number; label: string }[] = [];
for (let n = SCALE_MIN; n <= SCALE_MAX; n++) NUMBERS.push({ value: n, label: String(n) });

type Props = {
  label: string;
  /** What 1 and 10 mean, e.g. ["Not at all", "Very"]. */
  ends: [string, string];
  value: number | undefined;
  onChange: (value: number) => void;
  error?: string;
};

/** A 1–10 question, answered with one tap. */
export function ScaleQuestion({ label, ends, value, onChange, error }: Props) {
  return (
    <View style={{ gap: space.xs }}>
      <ChipGroup label={label} options={NUMBERS} value={value} onChange={onChange} error={error} />
      <AppText variant="caption">
        1 = {ends[0]} · 10 = {ends[1]}
      </AppText>
    </View>
  );
}
