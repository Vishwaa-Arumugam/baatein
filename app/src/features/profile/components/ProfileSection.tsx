import { fieldErrors, updateMeInput, type LanguageCode, type UserDto } from "@baatein/contracts";
import { useState } from "react";
import { StyleSheet } from "react-native";
import { isValidationError } from "../../../shared/api/client";
import { languageOptions } from "../../../shared/options";
import { space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Button } from "../../../shared/ui/Button";
import { Card } from "../../../shared/ui/Card";
import { ChipGroup } from "../../../shared/ui/ChipGroup";
import { ErrorNote } from "../../../shared/ui/ErrorNote";
import { TextField } from "../../../shared/ui/TextField";
import { useUpdateMe } from "../api";

/** Edit your name and language. Changing language reloads every question in it. */
export function ProfileSection({ me }: { me: UserDto }) {
  const updateMe = useUpdateMe();
  const [name, setName] = useState(me.name);
  const [language, setLanguage] = useState<LanguageCode>(me.language);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [justSaved, setJustSaved] = useState(false);

  const changed = name !== me.name || language !== me.language;

  function save() {
    const parsed = updateMeInput.safeParse({ name, language });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    updateMe.mutate(parsed.data, {
      onSuccess: () => setJustSaved(true),
      onError: (error) => {
        if (isValidationError(error)) setErrors(error.fields);
      },
    });
  }

  function changeName(text: string) {
    setName(text);
    setJustSaved(false);
  }

  function changeLanguage(code: LanguageCode) {
    setLanguage(code);
    setJustSaved(false);
  }

  let buttonTitle = "Save changes";
  if (justSaved && !changed) buttonTitle = "Saved";

  const showServerError = updateMe.isError && !isValidationError(updateMe.error);

  return (
    <Card style={styles.section}>
      <AppText variant="heading">Your profile</AppText>
      <TextField label="Name" value={name} onChangeText={changeName} error={errors.name} />
      <ChipGroup
        label="Your language"
        options={languageOptions}
        value={language}
        onChange={changeLanguage}
        error={errors.language}
      />
      {showServerError ? <ErrorNote message={updateMe.error.message} /> : null}
      <Button title={buttonTitle} kind="secondary" onPress={save} loading={updateMe.isPending} disabled={!changed} />
    </Card>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.lg },
});
