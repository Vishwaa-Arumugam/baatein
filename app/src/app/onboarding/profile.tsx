import { createUserInput, fieldErrors, LANGUAGES, type LanguageCode } from "@baatein/contracts";
import { useState } from "react";
import { View } from "react-native";
import { useCreateUser } from "../../features/profile/api";
import { ApiError } from "../../shared/api/client";
import { useSession } from "../../shared/session/SessionProvider";
import { space } from "../../shared/theme";
import { AppText } from "../../shared/ui/AppText";
import { Button } from "../../shared/ui/Button";
import { ChipGroup } from "../../shared/ui/ChipGroup";
import { ErrorNote } from "../../shared/ui/ErrorNote";
import { Screen } from "../../shared/ui/Screen";
import { TextField } from "../../shared/ui/TextField";

const languageOptions = LANGUAGES.map((l) => ({ value: l.code, label: l.label }));

export default function Profile() {
  const { signIn } = useSession();
  const createUser = useCreateUser();
  const [name, setName] = useState("");
  const [language, setLanguage] = useState<LanguageCode | undefined>();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = () => {
    const parsed = createUserInput.safeParse({ name, language });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    // Signing in flips the guard in _layout.tsx, which takes us to Home.
    createUser.mutate(parsed.data, {
      onSuccess: ({ token }) => signIn(token),
      onError: (e) => e instanceof ApiError && setErrors(e.fields),
    });
  };

  const networkError = createUser.error && !(createUser.error instanceof ApiError && createUser.error.status === 400);

  return (
    <Screen edges={["bottom"]} footer={<Button title="Continue" onPress={submit} loading={createUser.isPending} />}>
      <View style={{ gap: space.sm }}>
        <AppText variant="title">Let's get to know you</AppText>
        <AppText style={{ fontSize: 17 }}>No password needed. Your profile stays on this phone.</AppText>
      </View>
      <TextField
        label="What should we call you?"
        value={name}
        onChangeText={(t) => {
          setName(t);
          setErrors(({ name: _, ...rest }) => rest);
        }}
        placeholder="Your first name"
        autoCapitalize="words"
        autoFocus
        error={errors.name}
      />
      <ChipGroup
        label="Which language do you think in?"
        options={languageOptions}
        value={language}
        onChange={(l) => {
          setLanguage(l);
          setErrors(({ language: _, ...rest }) => rest);
        }}
        error={errors.language}
      />
      {networkError ? <ErrorNote message={createUser.error.message} /> : null}
    </Screen>
  );
}
