import type { KahaaniDto } from "@baatein/contracts";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Platform, StyleSheet, View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { API_URL } from "../../../shared/api/baseUrl";
import { colors, fonts, radius, space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { Button } from "../../../shared/ui/Button";
import { Card } from "../../../shared/ui/Card";
import { ErrorNote } from "../../../shared/ui/ErrorNote";
import { useKahaani, useMakeKahaaniLink } from "../api";

type Props = { parentId: string; name: string };

/**
 * Kahaani Call (Sarvam Voice Agents): send the parent a link, they tell a story to Baatein's
 * voice agent, and it comes back here with a reason to call. The agent listens; you do the calling.
 */
export function KahaaniCard({ parentId, name }: Props) {
  const kahaani = useKahaani(parentId);
  const make = useMakeKahaaniLink(parentId);
  const queryClient = useQueryClient();
  // The full link is only known right after it's made (the server keeps just a hash).
  const [link, setLink] = useState<string | null>(null);

  const latest = kahaani.data?.kahaani ?? null;
  const done = latest?.status === "done";
  const showingLink = latest?.status === "waiting" && link !== null;

  let makeTitle = `Make a link for ${name}`;
  if (latest) makeTitle = "Make a new link";
  let makeKind: "secondary" | "ghost" = "secondary";
  if (done) makeKind = "ghost";

  // A told story is now in the Family Book too.
  useEffect(() => {
    if (done) void queryClient.invalidateQueries({ queryKey: ["parents", parentId, "stories"] });
  }, [done, parentId, queryClient]);

  function makeLink() {
    make.mutate(undefined, { onSuccess: (made) => setLink(`${linkOrigin()}${made.link}`) });
  }

  return (
    <Card style={styles.card}>
      <AppText style={styles.eyebrow}>KAHAANI CALL</AppText>
      {done ? <StoryBack parentId={parentId} name={name} kahaani={latest} /> : null}

      {showingLink ? <SendLink name={name} link={link} /> : null}
      {latest?.status === "waiting" && !link ? (
        <AppText variant="caption">Waiting for {name} to open the link and tell a story…</AppText>
      ) : null}
      {latest?.status === "waiting" && latest.askedAboutLastCall ? (
        <AppText variant="caption">Baatein will first ask {name} how your last call felt.</AppText>
      ) : null}

      {!latest ? (
        <AppText variant="caption">
          Send {name} a link. {name} taps it and tells a story to Baatein's voice agent, in {name}'s own language. The
          story comes back to you, with something to ask when you call.
        </AppText>
      ) : null}

      {make.isError ? <ErrorNote message={make.error.message} /> : null}
      {showingLink ? null : <Button title={makeTitle} kind={makeKind} onPress={makeLink} loading={make.isPending} />}
    </Card>
  );
}

/**
 * The web app's own address when it's open in a browser: on the live site that's the https link,
 * and on a laptop it's localhost. Both let the browser use the microphone; a plain http LAN address doesn't.
 */
function linkOrigin(): string {
  if (Platform.OS === "web" && typeof window !== "undefined") return window.location.origin;
  return API_URL;
}

function SendLink({ name, link }: { name: string; link: string }) {
  const message = `${name}, I'd love to hear one of your stories. Tap this and just talk: ${link}`;
  return (
    <View style={{ gap: space.sm }}>
      <AppText variant="caption">Send this to {name}. It works in any phone's browser, no app needed.</AppText>
      <AppText selectable style={styles.link}>
        {link}
      </AppText>
      <Button title="Send on WhatsApp" onPress={() => void Linking.openURL(`https://wa.me/?text=${encodeURIComponent(message)}`)} />
      <Button title="Open it here" kind="ghost" onPress={() => void Linking.openURL(link)} />
    </View>
  );
}

type StoryBackProps = { parentId: string; name: string; kahaani: KahaaniDto };

/** The hand-back: how your last call felt to them, the story, and a nudge to call. */
function StoryBack({ parentId, name, kahaani }: StoryBackProps) {
  const story = kahaani.story?.text ?? null;
  const followUp = kahaani.followUp;

  if (!story && !kahaani.echo) {
    return <AppText variant="caption">{name} opened the link, but didn't tell a story this time. Try again another day.</AppText>;
  }
  return (
    <View style={{ gap: space.sm }}>
      {kahaani.echo ? <Echo name={name} echo={kahaani.echo} /> : null}
      {story ? (
        <>
          <AppText variant="heading">{name} just told Baatein a story</AppText>
          <AppText style={styles.story}>{story}</AppText>
        </>
      ) : null}
      {followUp ? (
        <View style={styles.ask}>
          <AppText variant="caption">Ask {name}:</AppText>
          <AppText style={styles.followUp}>{followUp}</AppText>
        </View>
      ) : null}
      <Button title={`Call ${name} now`} onPress={() => router.push(`/parent/${parentId}/call`)} />
    </View>
  );
}

/** Appreciation echo: you guessed your call wouldn't matter much. Here's what they said. */
function Echo({ name, echo }: { name: string; echo: string }) {
  return (
    <View style={styles.echo}>
      <AppText variant="caption">How your last call felt to {name}</AppText>
      <AppText style={styles.echoText}>“{echo}”</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md },
  eyebrow: { fontFamily: fonts.extrabold, color: colors.coral, letterSpacing: 1.2, fontSize: 12 },
  link: { fontSize: 13, color: colors.teal, backgroundColor: colors.tealSoft, padding: space.sm, borderRadius: radius.md },
  story: { fontSize: 17, lineHeight: 26 },
  ask: { gap: space.xs, backgroundColor: colors.coralSoft, borderRadius: radius.md, padding: space.md },
  followUp: { fontFamily: fonts.bold, color: colors.coralDeep, fontSize: 17, lineHeight: 26 },
  echo: { gap: space.xs, backgroundColor: colors.tealSoft, borderRadius: radius.md, padding: space.md },
  echoText: { fontFamily: fonts.bold, color: colors.teal, fontSize: 17, lineHeight: 26 },
});
