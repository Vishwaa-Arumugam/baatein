import { LANGUAGES, addresseeFor, type FinishKahaaniInput, type LanguageCode } from "@baatein/contracts";
import { randomBytes } from "node:crypto";
import { AppError, notFound } from "../../core/errors.js";
import type { Call, KahaaniCall, Parent, Story, User } from "../../domain/models.js";
import type { AgentLine, StoryExtractor, VoiceAgent, VoiceAgentIds } from "../../ports/conversation.js";
import type { Translator } from "../../ports/language.js";
import type { CallsRepository, KahaaniRepository, KahaaniWithFamily } from "../../ports/repositories.js";
import type { ParentsService } from "../parents/service.js";
import type { StoriesService } from "../stories/service.js";
import { hashToken } from "../users/service.js";

// Only ask about a call that's still fresh in her mind.
const ECHO_WITHIN_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

export type KahaaniInvite = {
  status: KahaaniCall["status"];
  parentName: string;
  childName: string;
  language: LanguageCode;
  invite: string;
  greeting: string;
  thanks: string;
  agent: VoiceAgentIds & { languageName: string };
};

/**
 * Kahaani Call: the user sends their parent a link. The parent opens it and tells a story to a
 * Sarvam Voice Agent, in their own language. The story goes into the Family Book, and comes back
 * to the user with something to ask about, so the next call is theirs. The AI never calls for them.
 */
export class KahaaniService {
  constructor(
    private readonly repo: KahaaniRepository,
    private readonly calls: CallsRepository,
    private readonly parents: ParentsService,
    private readonly stories: StoriesService,
    private readonly agent: VoiceAgent,
    private readonly translator: Translator,
    private readonly storyExtractor: StoryExtractor,
  ) {}

  /** Makes a new link for this parent. The token is only shown here, once. */
  async create(user: User, parentId: string): Promise<{ kahaani: KahaaniCall; link: string }> {
    const parent = await this.parents.get(user.id, parentId);
    // Fails with "unavailable" when the agent isn't set up, before a useless link is made.
    this.agent.ids();

    const echoCall = await this.callToAskAbout(parent);
    let echoCallId: string | null = null;
    if (echoCall) echoCallId = echoCall.id;

    const token = randomBytes(24).toString("base64url");
    const kahaani = await this.repo.create(parent.id, hashToken(token), echoCallId);
    return { kahaani, link: `/kahaani/${token}` };
  }

  /** The latest Kahaani Call for this parent, and the story it brought back. */
  async latest(user: User, parentId: string): Promise<{ kahaani: KahaaniCall; story: Story | null } | null> {
    const parent = await this.parents.get(user.id, parentId);
    const kahaani = await this.repo.latestForParent(parent.id);
    if (!kahaani) return null;

    let story: Story | null = null;
    if (kahaani.storyId) story = await this.stories.find(kahaani.storyId);
    return { kahaani, story };
  }

  /** What the parent sees when they open the link, in their language. */
  async invite(token: string): Promise<KahaaniInvite> {
    const { kahaani, parent, user } = await this.findByToken(token);
    const ids = this.agent.ids();
    const language = parent.language as LanguageCode;

    const invite = await this.inTheirLanguage(
      parent,
      `${user.name} would love to hear one of your stories. Tap the button and just talk, in your own language. Baatein will listen and pass your story on to ${user.name}.`,
    );
    const greeting = await this.inTheirLanguage(parent, await this.greetingFor(kahaani, parent, user));
    const thanks = await this.inTheirLanguage(parent, `Thank you! Your story is on its way to ${user.name}.`);

    return {
      status: kahaani.status,
      parentName: parent.name,
      childName: user.name,
      language,
      invite,
      greeting,
      thanks,
      agent: { ...ids, languageName: languageName(language) },
    };
  }

  /** Called by the Sarvam browser SDK before each session; the API key stays on the server. */
  async signedUrl(token: string, query: Record<string, string | undefined>): Promise<unknown> {
    const { kahaani } = await this.findByToken(token);
    if (kahaani.status === "done") throw alreadyTold();
    return this.agent.signedUrl(query);
  }

  /** After the conversation: keep the story and hand it back to the user. */
  async finish(token: string, input: FinishKahaaniInput): Promise<KahaaniCall> {
    const { kahaani, parent, user } = await this.findByToken(token);
    if (kahaani.status === "done") return kahaani;

    const lines = await this.transcript(input);
    const notes = await this.storyFrom(lines, user, parent, kahaani.echoCallId !== null);

    let storyId: string | null = null;
    if (notes.story) {
      const story = await this.stories.keepFromKahaani(user, parent, notes.story);
      storyId = story.id;
    }

    const finished = await this.repo.finish(kahaani.id, {
      interactionId: input.interactionId,
      storyId,
      followUp: notes.followUp,
      echo: notes.echo ?? null,
    });
    // Someone else finished it at the same moment; theirs stands.
    if (!finished) return kahaani;
    return finished;
  }

  /**
   * Appreciation echo: the user's most recent call, if it's recent and the agent hasn't already
   * asked about it. People expect their call to matter less than it does; hearing it from her fixes that.
   */
  private async callToAskAbout(parent: Parent): Promise<Call | null> {
    const debriefed = await this.calls.listDebriefed(parent.id);
    const last = debriefed[debriefed.length - 1];
    if (!last || !last.debriefedAt) return null;
    if (Date.now() - last.debriefedAt.getTime() > ECHO_WITHIN_DAYS * DAY_MS) return null;

    const previous = await this.repo.latestForParent(parent.id);
    const alreadyAsked = previous?.echoCallId === last.id && previous.status === "done";
    if (alreadyAsked) return null;
    return last;
  }

  /**
   * Kept short on purpose: Samvaad starts its silence timer when it has sent the greeting, not when
   * the phone has finished playing it, so a long greeting can get "are you still there?" before she answers.
   * The page above the button already explains who Baatein is.
   */
  private async greetingFor(kahaani: KahaaniCall, parent: Parent, user: User): Promise<string> {
    const hello = `Hello ${parent.name}! I'm Baatein.`;
    if (!kahaani.echoCallId) return `${hello} ${user.name} would love to hear one of your stories. Shall we begin?`;

    const debriefed = await this.calls.listDebriefed(parent.id);
    const call = debriefed.find((c) => c.id === kahaani.echoCallId);
    let when = "recently";
    if (call) when = `on ${weekday(call.createdAt)}`;
    return `${hello} ${user.name} called you ${when}. How did that call feel for you?`;
  }

  private async findByToken(token: string): Promise<KahaaniWithFamily> {
    const found = await this.repo.findByTokenHash(hashToken(token));
    if (!found) throw notFound("Kahaani link");
    return found;
  }

  /**
   * Samvaad's own transcript if it's ready; otherwise the one the browser heard live.
   * Right after a call, Samvaad's copy can have the agent's lines but not yet the parent's.
   */
  private async transcript(input: FinishKahaaniInput): Promise<AgentLine[]> {
    try {
      const lines = await this.agent.transcript(input.interactionId);
      if (parentSpoke(lines)) return lines;
    } catch (e) {
      console.warn(`Kahaani transcript from Samvaad failed, using the live one: ${(e as Error).message}`);
    }
    return input.lines;
  }

  private async storyFrom(lines: AgentLine[], user: User, parent: Parent, askedAboutLastCall: boolean) {
    if (!parentSpoke(lines)) return { story: null, followUp: null };

    const transcript = lines
      .map((line) => {
        let speaker = parent.name;
        if (line.speaker === "agent") speaker = "Baatein";
        return `${speaker}: ${line.text}`;
      })
      .join("\n");

    let echoFor: string | undefined;
    if (askedAboutLastCall) echoFor = user.name;

    try {
      return await this.storyExtractor.extract({
        transcript,
        parentName: parent.name,
        relation: parent.relation,
        question: null,
        replyLanguage: user.language as LanguageCode,
        source: "kahaani",
        echoFor,
      });
    } catch (e) {
      console.warn(`Kahaani story notes failed: ${(e as Error).message}`);
      return { story: null, followUp: null };
    }
  }

  /** English source text, translated for the parent. English is the fallback if translation fails. */
  private async inTheirLanguage(parent: Parent, text: string): Promise<string> {
    if (parent.language === "en-IN") return text;
    try {
      return await this.translator.translate({
        text,
        to: parent.language as LanguageCode,
        addressee: addresseeFor(parent.relation),
      });
    } catch (e) {
      console.warn(`Kahaani translation failed, showing English: ${(e as Error).message}`);
      return text;
    }
  }
}

/** "Sunday", in India's time zone. */
function weekday(date: Date): string {
  return date.toLocaleDateString("en-IN", { weekday: "long", timeZone: "Asia/Kolkata" });
}

function parentSpoke(lines: AgentLine[]): boolean {
  return lines.some((line) => line.speaker === "parent" && line.text.trim() !== "");
}

function alreadyTold() {
  return new AppError(400, "validation_failed", "This story has already been told. Ask for a new link.");
}

/** "ta-IN" → "Tamil", the language names Samvaad uses. */
function languageName(code: string): string {
  const language = LANGUAGES.find((l) => l.code === code);
  if (!language) return "English";
  return language.english;
}
