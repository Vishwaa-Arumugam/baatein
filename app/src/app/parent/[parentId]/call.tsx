import { fieldErrors, startCallInput } from "@baatein/contracts";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Linking, Platform, View } from "react-native";
import { useStartCall } from "../../../features/calls/api";
import { ScaleQuestion } from "../../../features/calls/components/ScaleQuestion";
import { useParent } from "../../../features/parents/api";
import { useCurrentQuestion } from "../../../features/questions/api";
import { space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Button } from "../../../shared/ui/Button";
import { Card } from "../../../shared/ui/Card";
import { ErrorNote } from "../../../shared/ui/ErrorNote";
import { ErrorScreen, LoadingScreen } from "../../../shared/ui/QueryStates";
import { Screen } from "../../../shared/ui/Screen";
import { useFieldErrors } from "../../../shared/useFieldErrors";

/** Before the call: a quick guess at how it'll go, then the phone dialer. */
export default function BeforeTheCall() {
  const { parentId } = useLocalSearchParams<{ parentId: string }>();
  const parent = useParent(parentId);
  const current = useCurrentQuestion(parentId);
  const startCall = useStartCall();
  const [awkward, setAwkward] = useState<number | undefined>();
  const [joy, setJoy] = useState<number | undefined>();
  const { errors, setErrors, clear } = useFieldErrors();

  if (parent.isPending) return <LoadingScreen />;
  if (parent.isError) return <ErrorScreen message={parent.error.message} />;

  const p = parent.data;
  const question = current.data?.question ?? null;

  function call() {
    const input = { parentId: p.id, questionEntryId: question?.entryId, forecastAwkward: awkward, forecastJoy: joy };
    const parsed = startCallInput.safeParse(input);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    startCall.mutate(parsed.data, {
      onSuccess: ({ call: started }) => {
        openDialer(p.phone);
        // When they come back from the call, the check-in is waiting.
        router.replace(`/call/${started.id}/debrief`);
      },
    });
  }

  const callButton = <Button title={`Call ${p.name}`} onPress={call} loading={startCall.isPending} />;

  return (
    <Screen edges={["bottom"]} footer={callButton}>
      <View style={{ gap: space.xs }}>
        <AppText variant="title">Before you call {p.name}</AppText>
        <AppText style={{ fontSize: 17 }}>Two quick guesses. We'll compare them with how it really goes.</AppText>
      </View>

      {question ? (
        <Card style={{ gap: space.xs }}>
          <AppText variant="caption">This week's question</AppText>
          <AppText variant="heading">{question.forMe.text}</AppText>
        </Card>
      ) : null}

      <ScaleQuestion
        label="How awkward do you think it'll feel?"
        ends={["Not at all", "Very awkward"]}
        value={awkward}
        onChange={(n) => {
          setAwkward(n);
          clear("forecastAwkward");
        }}
        error={errors.forecastAwkward}
      />
      <ScaleQuestion
        label={`How happy will ${p.name} be that you called?`}
        ends={["Not really", "Over the moon"]}
        value={joy}
        onChange={(n) => {
          setJoy(n);
          clear("forecastJoy");
        }}
        error={errors.forecastJoy}
      />

      {startCall.isError ? <ErrorNote message={startCall.error.message} /> : null}
    </Screen>
  );
}

/** Opens the phone's own dialer. A browser can't place calls, so the web version skips it. */
function openDialer(phone: string) {
  if (Platform.OS === "web") return;
  void Linking.openURL(`tel:${phone}`);
}
