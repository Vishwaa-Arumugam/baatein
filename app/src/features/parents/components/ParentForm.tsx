import {
  createParentInput,
  DAYS,
  fieldErrors,
  LANGUAGES,
  RELATIONS,
  type CreateParentInput,
  type LanguageCode,
  type Relation,
} from "@baatein/contracts";
import { useState } from "react";
import { View } from "react-native";
import { ApiError } from "../../../shared/api/client";
import { space } from "../../../shared/theme";
import { Button } from "../../../shared/ui/Button";
import { ChipGroup } from "../../../shared/ui/ChipGroup";
import { ErrorNote } from "../../../shared/ui/ErrorNote";
import { Screen } from "../../../shared/ui/Screen";
import { TextField } from "../../../shared/ui/TextField";
import { TimeStepper } from "../../../shared/ui/TimeStepper";

export type ParentFormValues = {
  relation?: Relation;
  name: string;
  /** The 10 digits after +91, as typed. */
  phone: string;
  language: LanguageCode;
  ritualDay: number;
  ritualTime: string;
};

type Props = {
  initial: ParentFormValues;
  submitLabel: string;
  onSubmit: (input: CreateParentInput) => Promise<unknown>;
};

const relationOptions = RELATIONS.map((r) => ({ value: r, label: r }));
const languageOptions = LANGUAGES.map((l) => ({ value: l.code, label: l.label }));
const dayOptions = DAYS.map((d, i) => ({ value: i, label: d }));

export function ParentForm({ initial, submitLabel, onSubmit }: Props) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof ParentFormValues>(key: K, value: ParentFormValues[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors(({ [key]: _, ...rest }) => rest);
  };

  // Picking "Amma" fills the name with "Amma" too, unless you've typed your own.
  const pickRelation = (relation: Relation) => {
    const nameIsDefault = values.name === "" || values.name === values.relation;
    set("relation", relation);
    if (nameIsDefault) set("name", relation === "Other" ? "" : relation);
  };

  const submit = async () => {
    setFormError(null);
    // Same rules as the server, checked here first so mistakes show instantly.
    const parsed = createParentInput.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setSaving(true);
    try {
      await onSubmit(values as CreateParentInput);
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fields).length) setErrors(e.fields);
      else setFormError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      edges={["bottom"]}
      footer={<Button title={submitLabel} onPress={submit} loading={saving} />}
    >
      <View style={{ gap: space.xl }}>
        <ChipGroup
          label="Who is this?"
          options={relationOptions}
          value={values.relation}
          onChange={pickRelation}
          error={errors.relation}
        />
        <TextField
          label="What do you call them?"
          value={values.name}
          onChangeText={(t) => set("name", t)}
          placeholder="Amma, Appa, Nani…"
          autoCapitalize="words"
          error={errors.name}
        />
        <TextField
          label="Their mobile number"
          prefix="+91"
          value={values.phone}
          onChangeText={(t) => set("phone", t)}
          placeholder="98765 43210"
          keyboardType="phone-pad"
          maxLength={14}
          error={errors.phone}
        />
        <ChipGroup
          label="Language they're most at home in"
          options={languageOptions}
          value={values.language}
          onChange={(l) => set("language", l)}
          error={errors.language}
        />
        <ChipGroup
          label="Your weekly call day"
          options={dayOptions}
          value={values.ritualDay}
          onChange={(d) => set("ritualDay", d)}
          error={errors.ritualDay}
        />
        <TimeStepper label="At what time?" value={values.ritualTime} onChange={(t) => set("ritualTime", t)} />
        {formError ? <ErrorNote message={formError} /> : null}
      </View>
    </Screen>
  );
}
