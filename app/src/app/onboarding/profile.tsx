import { createUserInput, fieldErrors, type LanguageCode } from "@baatein/contracts";
import { useState } from "react";
import { View } from "react-native";
import { useCreateUser } from "../../features/profile/api";
import { isValidationError } from "../../shared/api/client";
import { languageOptions } from "../../shared/options";
import { useSession } from "../../shared/session/SessionProvider";
import { space } from "../../shared/theme";
import { AppText } from "../../shared/ui/AppText";
import { Button } from "../../shared/ui/Button";
import { ChipGroup } from "../../shared/ui/ChipGroup";
import { ErrorNote } from "../../shared/ui/ErrorNote";
import { Screen } from "../../shared/ui/Screen";
import { TextField } from "../../shared/ui/TextField";

export default function Profile() {
  const { signIn } = useSession();
  const createUser = useCreateUser();
  const [name, setName] = useState("");
  const [language, setLanguage] = useState<LanguageCode | undefined>();
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit() {
    const parsed = createUserInput.safeParse({ name, language });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    // Signing in flips the guard in _layout.tsx, which takes us to Home.
    createUser.mutate(parsed.data, {
      onSuccess: ({ token }) => signIn(token),
      onError: (error) => {
        if (isValidationError(error)) setErrors(error.fields);
      },
    });
  }

  function changeName(text: string) {
    setName(text);
    setErrors((current) => ({ ...current, name: "" }));
  }

  function changeLanguage(code: LanguageCode) {
    setLanguage(code);
    setErrors((current) => ({ ...current, language: "" }));
  }

  // Field problems show under each field; anything else (e.g. no network) shows here.
  const showServerError = createUser.isError && !isValidationError(createUser.error);

  return (
    <Screen edges={["bottom"]} footer={<Button title="Continue" onPress={submit} loading={createUser.isPending} />}>
      <View style={{ gap: space.sm }}>
        <AppText variant="title">Let's get to know you</AppText>
        <AppText style={{ fontSize: 17 }}>No password needed. Your profile stays on this phone.</AppText>
      </View>
      <TextField
        label="What should we call you?"
        value={name}
        onChangeText={changeName}
        placeholder="Your first name"
        autoCapitalize="words"
        autoFocus
        error={errors.name}
      />
      <ChipGroup
        label="Which language do you think in?"
        options={languageOptions}
        value={language}
        onChange={changeLanguage}
        error={errors.language}
      />
      {showServerError ? <ErrorNote message={createUser.error.message} /> : null}
    </Screen>
  );
}
