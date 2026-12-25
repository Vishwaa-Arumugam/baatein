import type { CreateParentInput } from "@baatein/contracts";
import { View } from "react-native";
import { dayOptions, languageOptions, relationOptions } from "../../../shared/options";
import { space } from "../../../shared/theme";
import { Button } from "../../../shared/ui/Button";
import { ChipGroup } from "../../../shared/ui/ChipGroup";
import { ErrorNote } from "../../../shared/ui/ErrorNote";
import { Screen } from "../../../shared/ui/Screen";
import { TextField } from "../../../shared/ui/TextField";
import { TimeStepper } from "../../../shared/ui/TimeStepper";
import { useParentForm, type ParentFormValues } from "../hooks/useParentForm";

export type { ParentFormValues };

type Props = {
  initial: ParentFormValues;
  submitLabel: string;
  onSubmit: (input: CreateParentInput) => Promise<unknown>;
};

/** The Add/Edit parent form. The logic lives in useParentForm; this file only draws it. */
export function ParentForm({ initial, submitLabel, onSubmit }: Props) {
  const form = useParentForm(initial, onSubmit);
  const { values, errors } = form;

  const saveButton = <Button title={submitLabel} onPress={form.submit} loading={form.saving} />;

  return (
    <Screen edges={["bottom"]} footer={saveButton}>
      <View style={{ gap: space.xl }}>
        <ChipGroup
          label="Who is this?"
          options={relationOptions}
          value={values.relation}
          onChange={form.pickRelation}
          error={errors.relation}
        />
        <TextField
          label="What do you call them?"
          value={values.name}
          onChangeText={(text) => form.setField("name", text)}
          placeholder="Amma, Appa, Nani…"
          autoCapitalize="words"
          error={errors.name}
        />
        <TextField
          label="Their mobile number"
          prefix="+91"
          value={values.phone}
          onChangeText={(text) => form.setField("phone", text)}
          placeholder="98765 43210"
          keyboardType="phone-pad"
          maxLength={14}
          error={errors.phone}
        />
        <ChipGroup
          label="Language they're most at home in"
          options={languageOptions}
          value={values.language}
          onChange={(language) => form.setField("language", language)}
          error={errors.language}
        />
        <ChipGroup
          label="Your weekly call day"
          options={dayOptions}
          value={values.ritualDay}
          onChange={(day) => form.setField("ritualDay", day)}
          error={errors.ritualDay}
        />
        <TimeStepper
          label="At what time?"
          value={values.ritualTime}
          onChange={(time) => form.setField("ritualTime", time)}
        />
        {form.formError ? <ErrorNote message={form.formError} /> : null}
      </View>
    </Screen>
  );
}
