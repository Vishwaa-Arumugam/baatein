import type { KahaaniInviteDto } from "@baatein/contracts";
import { Ionicons } from "@expo/vector-icons";
import {
  AgentState,
  BrowserAudioInterface,
  ConversationAgent,
  InteractionType,
  type InteractionConfig,
} from "@sarvam/voice-agents-sdk/browser";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { API_URL } from "../../../shared/api/baseUrl";
import { colors, fonts, space } from "../../../shared/theme";
import { AppText } from "../../../shared/ui/AppText";
import { ErrorNote } from "../../../shared/ui/ErrorNote";
import { useFinishKahaani } from "../api";

type Line = { speaker: "agent" | "parent"; text: string };

// If the agent hasn't started listening or speaking by then, something is stuck.
const CONNECT_TIMEOUT_MS = 15_000;
type Phase = "ready" | "talking" | "saving" | "done";
type Props = { token: string; invite: KahaaniInviteDto };

/**
 * The parent's side of a Kahaani Call: one big button, then a live voice conversation with
 * the Sarvam Voice Agent. Our server hands the SDK a signed session URL, so no key is in the browser.
 */
export function KahaaniTalk({ token, invite }: Props) {
  const finish = useFinishKahaani(token);
  const agentRef = useRef<ConversationAgent | null>(null);
  const linesRef = useRef<Line[]>([]);
  const finishedRef = useRef(false);
  const [phase, setPhase] = useState<Phase>(firstPhase(invite));
  const [agentState, setAgentState] = useState<AgentState>(AgentState.IDLE);
  const [lines, setLines] = useState<Line[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      agentRef.current?.stop().catch(() => {});
    };
  }, []);

  async function start() {
    setError(null);
    // Browsers only allow the microphone on https (or localhost). Without it the SDK just hangs.
    if (!canUseMicrophone()) {
      setError("This link needs https to use the microphone. Please open the https link.");
      return;
    }
    finishedRef.current = false;
    linesRef.current = [];
    setLines([]);

    const agent = new ConversationAgent({
      apiKey: "",
      baseUrl: `${API_URL}/api/v1/kahaani/${token}/agent/`,
      config: {
        org_id: invite.agent.orgId,
        workspace_id: invite.agent.workspaceId,
        app_id: invite.agent.appId,
        user_identifier: `kahaani-${token.slice(0, 8)}`,
        user_identifier_type: "custom",
        interaction_type: InteractionType.CALL,
        input_sample_rate: 16000,
        output_sample_rate: 16000,
        // Start listening in their language, not the agent's default.
        initial_language_name: invite.agent.languageName as InteractionConfig["initial_language_name"],
        initial_bot_message: invite.greeting,
        agent_variables: {
          parent_name: invite.parentName,
          child_name: invite.childName,
          parent_language: invite.agent.languageName,
        },
      },
      audioInterface: new BrowserAudioInterface(16000),
      stateCallback: (state) => {
        setAgentState(state);
        if (state === AgentState.ERROR) void giveUp("The call dropped. Please tap to try again.");
      },
      transcriptCallback: async (message) => {
        let speaker: Line["speaker"] = "agent";
        if (message.role === "user") speaker = "parent";
        linesRef.current = [...linesRef.current, { speaker, text: message.content }];
        setLines(linesRef.current);
      },
      // The agent can end the call itself once the story is told.
      endCallback: async () => {
        await save();
      },
    });
    agentRef.current = agent;

    try {
      setPhase("talking");
      await agent.start();
    } catch (e) {
      agentRef.current = null;
      setPhase("ready");
      setError(micOrNetworkError(e));
      return;
    }

    setTimeout(() => {
      const state = agent.getState();
      const live = state === AgentState.LISTENING || state === AgentState.SPEAKING;
      if (agentRef.current === agent && !live) void giveUp("Couldn't connect. Please check the microphone and tap again.");
    }, CONNECT_TIMEOUT_MS);
  }

  /** Ends a session that never really started, so she can simply tap again. */
  async function giveUp(message: string) {
    const agent = agentRef.current;
    if (!agent || agent.getInteractionId()) return;
    finishedRef.current = true;
    agentRef.current = null;
    await agent.stop().catch(() => {});
    setPhase("ready");
    setError(message);
  }

  async function stop() {
    await agentRef.current?.stop().catch(() => {});
    await save();
  }

  async function save() {
    if (finishedRef.current) return;
    finishedRef.current = true;

    const interactionId = agentRef.current?.getInteractionId();
    agentRef.current = null;
    if (!interactionId) {
      setPhase("ready");
      setError("The call didn't connect. Please try again.");
      return;
    }

    setPhase("saving");
    finish.mutate(
      { interactionId, lines: linesRef.current },
      {
        onSuccess: () => setPhase("done"),
        onError: () => setPhase("done"),
      },
    );
  }

  if (phase === "done") {
    return (
      <View style={styles.center}>
        <View style={[styles.bigButton, styles.doneCircle]}>
          <Ionicons name="heart" size={64} color={colors.white} />
        </View>
        <AppText style={styles.invite}>{invite.thanks}</AppText>
      </View>
    );
  }

  return (
    <View style={styles.center}>
      <AppText variant="title" style={{ textAlign: "center" }}>
        {invite.childName} → {invite.parentName}
      </AppText>
      <AppText style={styles.invite}>{invite.invite}</AppText>

      {phase === "ready" ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Tap to talk" onPress={() => void start()} style={styles.bigButton}>
          <Ionicons name="mic" size={72} color={colors.white} />
        </Pressable>
      ) : null}

      {phase === "talking" ? (
        <>
          <TalkingCircle state={agentState} />
          <AppText variant="caption">{stateLabel(agentState)}</AppText>
          <Pressable accessibilityRole="button" accessibilityLabel="End the call" onPress={() => void stop()} style={styles.endButton}>
            <Ionicons name="call" size={30} color={colors.white} style={{ transform: [{ rotate: "135deg" }] }} />
          </Pressable>
        </>
      ) : null}

      {phase === "saving" ? <AppText variant="caption">Saving your story…</AppText> : null}
      {error ? <ErrorNote message={error} /> : null}
      <LiveTranscript lines={lines} parentName={invite.parentName} />
    </View>
  );
}

/** Teal while listening, coral while Baatein speaks. */
function TalkingCircle({ state }: { state: AgentState }) {
  let icon: "mic" | "volume-high" = "mic";
  let color: string = colors.teal;
  if (state === AgentState.SPEAKING) {
    icon = "volume-high";
    color = colors.coral;
  }
  return (
    <View style={[styles.bigButton, { backgroundColor: color }]}>
      <Ionicons name={icon} size={72} color={colors.white} />
    </View>
  );
}

/** The last few things said, so it's clear the agent is hearing her. */
function LiveTranscript({ lines, parentName }: { lines: Line[]; parentName: string }) {
  if (lines.length === 0) return null;
  return (
    <View style={styles.transcript}>
      {lines.slice(-4).map((line, i) => {
        let speaker = "Baatein";
        if (line.speaker === "parent") speaker = parentName;
        return (
          <AppText key={i} style={styles.line}>
            <AppText style={styles.speaker}>{speaker}: </AppText>
            {line.text}
          </AppText>
        );
      })}
    </View>
  );
}

function canUseMicrophone(): boolean {
  if (typeof window === "undefined" || !window.isSecureContext) return false;
  return Boolean(navigator.mediaDevices?.getUserMedia);
}

function firstPhase(invite: KahaaniInviteDto): Phase {
  if (invite.status === "done") return "done";
  return "ready";
}

function stateLabel(state: AgentState): string {
  if (state === AgentState.SPEAKING) return "Baatein is speaking…";
  if (state === AgentState.LISTENING) return "Listening…";
  return "Connecting…";
}

function micOrNetworkError(error: unknown): string {
  const name = (error as { name?: string } | null)?.name;
  if (name === "NotAllowedError") return "Please allow the microphone, then tap again.";
  if (name === "NotFoundError") return "No microphone found on this phone.";
  return "Couldn't start the call. Please try again in a minute.";
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.xl, padding: space.xl },
  invite: { fontSize: 22, lineHeight: 34, textAlign: "center", fontFamily: fonts.semibold, maxWidth: 520 },
  bigButton: {
    width: 168,
    height: 168,
    borderRadius: 84,
    backgroundColor: colors.coralDeep,
    alignItems: "center",
    justifyContent: "center",
  },
  doneCircle: { backgroundColor: colors.teal },
  endButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.error,
    alignItems: "center",
    justifyContent: "center",
  },
  transcript: { gap: space.xs, maxWidth: 520, width: "100%" },
  line: { fontSize: 15, lineHeight: 22, color: colors.inkMuted },
  speaker: { fontFamily: fonts.bold, color: colors.ink },
});
