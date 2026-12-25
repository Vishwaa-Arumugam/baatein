import { debriefInput, fieldErrors } from "@baatein/contracts";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useCall, useDebrief } from "../../../features/calls/api";
import { ScaleQuestion } from "../../../features/calls/components/ScaleQuestion";
import { VoiceNoteRecorder } from "../../../features/calls/components/VoiceNoteRecorder";
import { useVoiceNote } from "../../../features/calls/hooks/useVoiceNote";
import { useParent } from "../../../features/parents/api";
import { space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Button } from "../../../shared/ui/Button";
import { ChipGroup } from "../../../shared/ui/ChipGroup";
import { ErrorNote } from "../../../shared/ui/ErrorNote";
import { ErrorScreen, LoadingScreen } from "../../../shared/ui/QueryStates";
import { Screen } from "../../../shared/ui/Screen";
import { useFieldErrors } from "../../../shared/useFieldErrors";

const YES_NO = [
  { value: "true", label: "Yes, I asked" },
  { value: "false", label: "Not this time" },
] as const;

/** After the call: how it really went, plus an optional voice note. */
export default function CheckIn() {
  const { callId } = useLocalSearchParams<{ callId: string }>();
  const call = useCall(callId);
  const parentId = call.data?.call.parentId ?? "";
  const parent = useParent(parentId);
  const debrief = useDebrief(callId);
  const note = useVoiceNote();

  const [awkward, setAwkward] = useState<number | undefined>();
  const [joy, setJoy] = useState<number | undefined>();
  const [asked, setAsked] = useState<"true" | "false">("true");
  const { errors, setErrors, clear } = useFieldErrors();

  if (call.isPending || (parentId && parent.isPending)) return <LoadingScreen />;
  if (call.isError) return <ErrorScreen message={call.error.message} />;
  if (parent.isError) return <ErrorScreen message={parent.error.message} />;

  const name = parent.data?.name ?? "them";
  const question = call.data.call.question;

  // Already checked in (e.g. opened again later): go straight to the result.
  if (call.data.call.status === "debriefed") return <Redirect href={`/call/${callId}/reveal`} />;

  function submit() {
    let askedQuestion: "true" | "false" = "false";
    if (question) askedQuestion = asked;

    const parsed = debriefInput.safeParse({ actualAwkward: awkward, actualJoy: joy, askedQuestion });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    debrief.mutate(
      { fields: parsed.data, voiceNoteUri: note.uri },
      { onSuccess: () => router.replace(`/call/${callId}/reveal`) },
    );
  }

  let submitTitle = "See how it went";
  if (debrief.isPending && note.uri) submitTitle = "Listening to your note…";

  const submitButton = (
    <Button title={submitTitle} onPress={submit} loading={debrief.isPending} disabled={note.state === "recording"} />
  );

  return (
    <Screen edges={["bottom"]} footer={submitButton}>
      <View style={{ gap: space.xs }}>
        <AppText variant="title">How did it go with {name}?</AppText>
        <AppText style={{ fontSize: 17 }}>Be honest. Only you see this.</AppText>
      </View>

      {question ? (
        <ChipGroup label={`Did you ask: “${question.text}”`} options={YES_NO} value={asked} onChange={setAsked} />
      ) : null}

      <ScaleQuestion
        label="How awkward did it actually feel?"
        ends={["Not at all", "Very awkward"]}
        value={awkward}
        onChange={(n) => {
          setAwkward(n);
          clear("actualAwkward");
        }}
        error={errors.actualAwkward}
      />
      <ScaleQuestion
        label={`How happy did ${name} seem?`}
        ends={["Not really", "Over the moon"]}
        value={joy}
        onChange={(n) => {
          setJoy(n);
          clear("actualJoy");
        }}
        error={errors.actualJoy}
      />

      <VoiceNoteRecorder note={note} prompt={`What's one thing ${name} told you?`} />

      {debrief.isError ? <ErrorNote message={debrief.error.message} /> : null}
    </Screen>
  );
}
