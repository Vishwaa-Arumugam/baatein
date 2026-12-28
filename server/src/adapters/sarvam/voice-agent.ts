import type { AgentLine, VoiceAgent, VoiceAgentIds } from "../../ports/conversation.js";
import { ProviderUnavailableError } from "../../ports/language.js";

// Sarvam Voice Agents (Samvaad). The browser SDK (@sarvam/voice-agents-sdk) asks for a signed
// WebSocket URL before every session; we fetch it here so the API key never reaches the browser.
const RUNTIME_URL = "https://apps.sarvam.ai/api/app-runtime";
// Not under /api/scheduling like the OpenAPI spec's server URL suggests; this is where it really answers.
const ANALYTICS_URL = "https://apps.sarvam.ai/api/analytics/v1";

// Only these query fields from the SDK are passed on to Sarvam.
const SIGNED_URL_PARAMS = ["interaction_type", "version", "user_identifier", "user_identifier_type"];

type TranscriptReply = { messages?: { role: string; content: string }[] };

export class SarvamVoiceAgent implements VoiceAgent {
  constructor(
    private readonly apiKey: string,
    private readonly agent: VoiceAgentIds,
  ) {}

  ids(): VoiceAgentIds {
    return this.agent;
  }

  async signedUrl(query: Record<string, string | undefined>): Promise<unknown> {
    const { orgId, workspaceId, appId } = this.agent;
    const url = new URL(`${RUNTIME_URL}/orgs/${orgId}/workspaces/${workspaceId}/apps/${appId}/url`);
    for (const name of SIGNED_URL_PARAMS) {
      const value = query[name];
      if (value) url.searchParams.set(name, value);
    }

    console.log(`[sarvam] voice agents: signed session URL for ${appId}`);
    const response = await fetch(url, { headers: { "X-API-Key": this.apiKey } });
    if (!response.ok) throw await voiceAgentError("Starting the call", response);
    return response.json();
  }

  async transcript(interactionId: string): Promise<AgentLine[]> {
    const { orgId, workspaceId, appId } = this.agent;
    // IDs look like "20261228/98831160-19:22:26-aw167e9e"; Sarvam accepts the slash encoded as %2F.
    const url = `${ANALYTICS_URL}/${orgId}/${workspaceId}/${appId}/transcripts/${encodeURIComponent(interactionId)}`;

    console.log(`[sarvam] voice agents: transcript ${interactionId}`);
    const response = await fetch(url, { headers: { "X-API-Key": this.apiKey } });
    if (!response.ok) throw await voiceAgentError("Fetching the transcript", response);

    const reply = (await response.json()) as TranscriptReply;
    const lines: AgentLine[] = [];
    for (const message of reply.messages ?? []) {
      let speaker: AgentLine["speaker"] = "agent";
      if (message.role === "user") speaker = "parent";
      lines.push({ speaker, text: message.content });
    }
    return lines;
  }
}

async function voiceAgentError(what: string, response: Response): Promise<ProviderUnavailableError> {
  const body = await response.text().catch(() => "");
  console.warn(`[sarvam] voice agents ${response.status}: ${body.slice(0, 300)}`);
  if (response.status === 402) return new ProviderUnavailableError(`${what} failed: out of Sarvam credits`);
  if (response.status === 401 || response.status === 403) {
    return new ProviderUnavailableError(`${what} failed: Sarvam rejected the Voice Agents API key`);
  }
  return new ProviderUnavailableError(`${what} failed: Sarvam returned ${response.status}`);
}
