import type { CallDto } from "@baatein/contracts";
import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useCall } from "../../../features/calls/api";
import { CompareCard } from "../../../features/calls/components/CompareCard";
import { MoodNudge } from "../../../features/calls/components/MoodNudge";
import { awkwardVerdict, insightText, joyVerdict } from "../../../features/calls/feelings";
import { useParent } from "../../../features/parents/api";
import { colors, fonts, space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Button } from "../../../shared/ui/Button";
import { Card } from "../../../shared/ui/Card";
import { ErrorScreen, LoadingScreen } from "../../../shared/ui/QueryStates";
import { Screen } from "../../../shared/ui/Screen";

/** Your guess before the call, next to how it really went. */
export default function Reveal() {
  const { callId } = useLocalSearchParams<{ callId: string }>();
  const call = useCall(callId);
  const parentId = call.data?.call.parentId ?? "";
  const parent = useParent(parentId);

  if (call.isPending || (parentId && parent.isPending)) return <LoadingScreen />;
  if (call.isError) return <ErrorScreen message={call.error.message} />;

  const { call: c, insight } = call.data;
  const name = parent.data?.name ?? "them";

  if (!c.actual) return <ErrorScreen message="This call hasn't been checked in yet." />;

  const summary = insightText(insight, name);
  const forecast = c.forecast;
  const done = <Button title="Done" onPress={() => goToParent(c.parentId)} />;

  return (
    <Screen edges={["bottom"]} footer={done}>
      <AppText variant="title">You guessed. Here's how it went.</AppText>

      {forecast ? (
        <>
          <CompareCard
            title="How awkward it felt"
            guess={forecast.awkward}
            actual={c.actual.awkward}
            verdict={awkwardVerdict(forecast.awkward, c.actual.awkward)}
          />
          <CompareCard
            title={`How happy ${name} was`}
            guess={forecast.joy}
            actual={c.actual.joy}
            verdict={joyVerdict(forecast.joy, c.actual.joy, name)}
          />

        </>
      ) : (
        <NoGuessCard awkward={c.actual.awkward} joy={c.actual.joy} name={name} />
      )}

      {summary ? <AppText style={styles.summary}>{summary}</AppText> : null}

      <MoodNudge mood={c.mood} name={name} parentId={c.parentId} />

      <CallNotes call={c} name={name} />
    </Screen>
  );
}

/** Once guesses are skipped (the user is calibrated), just show how it went. */
function NoGuessCard({ awkward, joy, name }: { awkward: number; joy: number; name: string }) {
  return (
    <Card style={styles.notes}>
      <AppText variant="label">No guess this time. You already know how these calls go.</AppText>
      <AppText style={styles.story}>
        Awkward: {awkward}/10 · How happy {name} was: {joy}/10
      </AppText>
    </Card>
  );
}

function CallNotes({ call, name }: { call: CallDto; name: string }) {
  if (!call.story && !call.followUp && !call.transcript) return null;

  return (
    <Card style={styles.notes}>
      {call.story ? (
        <View style={styles.section}>
          <AppText variant="label">What {name} shared</AppText>
          <AppText style={styles.story}>{call.story}</AppText>
          {call.keptInFamilyBook ? <AppText style={styles.kept}>Saved to {name}'s Family Book</AppText> : null}
        </View>
      ) : null}
      {call.followUp ? (
        <View style={styles.section}>
          <AppText variant="label">Ask next time</AppText>
          <AppText style={styles.followUp}>{call.followUp}</AppText>
        </View>
      ) : null}
      {call.transcript ? (
        <View style={styles.section}>
          <AppText variant="label">Your voice note</AppText>
          <AppText variant="caption">“{call.transcript}”</AppText>
        </View>
      ) : null}
    </Card>
  );
}

function goToParent(parentId: string) {
  if (router.canGoBack()) router.back();
  else router.replace(`/parent/${parentId}`);
}

const styles = StyleSheet.create({
  summary: { fontFamily: fonts.semibold, color: colors.teal, textAlign: "center", fontSize: 16 },
  notes: { gap: space.lg },
  section: { gap: space.xs },
  story: { fontSize: 17, lineHeight: 26 },
  kept: { color: colors.teal, fontFamily: fonts.semibold, fontSize: 14 },
  followUp: { fontFamily: fonts.bold, color: colors.coralDeep, fontSize: 17, lineHeight: 26 },
});
