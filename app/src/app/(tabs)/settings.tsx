import { fieldErrors, LANGUAGES, updateMeInput, type LanguageCode } from "@baatein/contracts";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useMe, useUpdateMe } from "../../features/profile/api";
import { API_URL } from "../../shared/api/baseUrl";
import { ApiError } from "../../shared/api/client";
import { useSession } from "../../shared/session/SessionProvider";
import { colors, space } from "../../shared/theme";
import { AppText } from "../../shared/ui/AppText";
import { Button } from "../../shared/ui/Button";
import { Card } from "../../shared/ui/Card";
import { ChipGroup } from "../../shared/ui/ChipGroup";
import { ErrorNote } from "../../shared/ui/ErrorNote";
import { Screen } from "../../shared/ui/Screen";
import { TextField } from "../../shared/ui/TextField";

const languageOptions = LANGUAGES.map((l) => ({ value: l.code, label: l.label }));

export default function Settings() {
  const me = useMe();
  const updateMe = useUpdateMe();
  const { signOut } = useSession();
  const [name, setName] = useState("");
  const [language, setLanguage] = useState<LanguageCode | undefined>();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (me.data) {
      setName(me.data.name);
      setLanguage(me.data.language);
    }
  }, [me.data]);

  const changed = !!me.data && (name !== me.data.name || language !== me.data.language);

  const save = () => {
    const parsed = updateMeInput.safeParse({ name, language });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    updateMe.mutate(parsed.data, {
      onSuccess: () => setSaved(true),
      onError: (e) => e instanceof ApiError && setErrors(e.fields),
    });
  };

  if (me.isPending) return <ActivityIndicator color={colors.coral} style={{ flex: 1 }} />;

  return (
    <Screen edges={["top"]}>
      <AppText variant="title">Settings</AppText>
      {me.isError ? <ErrorNote message={me.error.message} /> : null}

      <Card style={styles.section}>
        <AppText variant="heading">Your profile</AppText>
        <TextField
          label="Name"
          value={name}
          onChangeText={(t) => {
            setName(t);
            setSaved(false);
          }}
          error={errors.name}
        />
        <ChipGroup
          label="Your language"
          options={languageOptions}
          value={language}
          onChange={(l) => {
            setLanguage(l);
            setSaved(false);
          }}
          error={errors.language}
        />
        {updateMe.isError && !(updateMe.error instanceof ApiError && updateMe.error.status === 400) ? (
          <ErrorNote message={updateMe.error.message} />
        ) : null}
        <Button
          title={saved && !changed ? "Saved" : "Save changes"}
          kind="secondary"
          onPress={save}
          loading={updateMe.isPending}
          disabled={!changed}
        />
      </Card>

      <ServerStatus />

      <Card style={styles.section}>
        <AppText variant="heading">Start over</AppText>
        <AppText variant="caption">
          This forgets your profile on this phone. There's no password, so you won't be able to get it back.
        </AppText>
        {confirmReset ? (
          <View style={{ gap: space.sm }}>
            <Button title="Yes, start over" kind="danger" onPress={() => void signOut()} />
            <Button title="Cancel" kind="ghost" onPress={() => setConfirmReset(false)} />
          </View>
        ) : (
          <Button title="Start over on this phone" kind="danger" onPress={() => setConfirmReset(true)} />
        )}
      </Card>
    </Screen>
  );
}

function ServerStatus() {
  const health = useQuery({
    queryKey: ["health"],
    queryFn: async () => (await fetch(`${API_URL}/health`)).json() as Promise<{ ok: boolean; db: boolean }>,
    retry: false,
  });
  const connected = health.data?.ok === true;
  return (
    <Card style={styles.section}>
      <AppText variant="heading">Connection</AppText>
      <View style={styles.statusRow}>
        <View style={[styles.dot, { backgroundColor: connected ? colors.teal : colors.error }]} />
        <AppText>
          {health.isPending ? "Checking…" : connected ? "Server and database connected" : "Can't reach the server"}
        </AppText>
      </View>
      <AppText variant="caption">{API_URL}</AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.lg },
  statusRow: { flexDirection: "row", alignItems: "center", gap: space.sm },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
