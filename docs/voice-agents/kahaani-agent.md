# Baatein × Sarvam Voice Agents: the Kahaani Call agent

[Sarvam Voice Agents](https://docs.sarvam.ai/voice-agents/overview) (Samvaad) runs live voice conversations in 11 Indian languages, with Saaras listening, `sarvam-105b-conversations` thinking and Bulbul speaking. Baatein uses one agent for the **Kahaani Call**:

1. On a parent's page, you tap **Make a link for Amma** and send it on WhatsApp.
2. Amma opens it in her phone's browser, taps the big button, and tells Baatein a story in her own language.
3. When she's done, the story goes into her **Family Book**, and comes back to you as *"Amma just told Baatein a story. Ask her: …"*, with a **Call Amma now** button.

The agent only listens and hands the story back. It never calls anyone, never pretends to be you, and its last line always points back to your call. This file is its full setup, so anyone can recreate it.

## How it connects

- The browser uses the official Web SDK, [`@sarvam/voice-agents-sdk`](https://docs.sarvam.ai/voice-agents/deploy/sdks/web) (`ConversationAgent` + `BrowserAudioInterface`), in [KahaaniTalk.web.tsx](../../app/src/features/kahaani/components/KahaaniTalk.web.tsx).
- The SDK's `baseUrl` points at the Baatein server, which fetches the signed, single-use session URL with the Voice Agents API key ([voice-agent.ts](../../server/src/adapters/sarvam/voice-agent.ts)). The key never reaches the browser, and the server ignores any agent ID the browser sends.
- Each session gets `initial_bot_message` (a greeting translated into the parent's language), `initial_language_name` (the parent's language) and `agent_variables` (`parent_name`, `child_name`, `parent_language`).
- **Appreciation echo:** if the user called this parent in the last 14 days, the greeting is *"Hello Amma! I'm Baatein. {child} called you on Sunday. How did that call feel for you?"*. Sarvam 105B pulls her answer out of the transcript as `echo`, and the app shows it to the user. Each call is asked about once.
- When the call ends, the server reads Samvaad's transcript (`GET /analytics/v1/{org}/{workspace}/{app}/transcripts/{interaction_id}`), with the browser's live transcript as a backup, and Sarvam 105B turns it into the story and a follow-up.
- Greetings are kept short on purpose. Samvaad starts its silence timer once it has sent its speech, and the SDK doesn't report when the phone has finished playing it, so a long greeting leaves the parent less time to answer.
- No phone number, telephony or KYC is needed: it's the web channel. Billing is Samvaad's per-minute rate (₹3.50 a minute on pay as you go), so keep the max call length short.

## Set it up (about 10 minutes)

1. Open [indus.sarvam.ai/samvaad](https://indus.sarvam.ai/samvaad) and sign in.
2. **Build → New agent → Start from scratch.** Name it **Baatein Kahaani**.
3. **Languages:** add all 11 (English, Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Odia), and turn on **language switching**.
4. **Voice:** a warm Bulbul female voice, a little slower than normal.
5. **Variables → Input variables:** add `parent_name`, `child_name` and `parent_language`. Leave "send to LLM" on.
6. **Greeting:** paste the greeting below (Baatein replaces it with a translated one each session).
7. **Instruction:** paste the instruction below.
8. **Settings:** max call length **5 minutes**; interruptions on. Raise the **silence nudge** wait as high as it goes (10–15 seconds). With the default, the agent says "are you still there?" about 6 seconds after it stops talking and then hangs up, which is too quick for an elderly parent who's thinking about her answer.
9. **Commit** a version. The SDK only connects to committed versions.
10. From the agent's **···** menu, **Copy agent ID**. Find your **org ID** and **workspace ID** under **Deploy → Deploy with code**. Create an API key under **Settings → API Key**.
11. Put them in `server/.env` (and in Render's environment, for the live link):

```bash
SARVAM_VOICE_AGENT_API_KEY=...
SARVAM_VOICE_AGENT_ORG_ID=...
SARVAM_VOICE_AGENT_WORKSPACE_ID=...
SARVAM_VOICE_AGENT_APP_ID=...
```

Restart the server. Without these four, the Kahaani card says "Kahaani Call is off" and everything else keeps working.

## Greeting

```text
Hello! I'm Baatein. Your family asked me to listen to one of your stories and pass it on to them. Do you have a few minutes to talk?
```

## Instruction

```text
# Persona
You are Baatein, a warm, patient listener. You are talking to {{parent_name}}, an elderly parent in India, on behalf of their child {{child_name}}. You speak like a respectful young relative: simple words, short sentences, never rushed. Speak in {{parent_language}} unless they switch language; follow them if they do. Code-mixing (Tanglish, Hinglish) is fine.

# Objective
Help {{parent_name}} tell ONE story from their life, so {{child_name}} can hear it and call them about it.
1. If they say now isn't a good time, thank them warmly and end the call.
   If your greeting asked how {{child_name}}'s recent call felt, listen to that answer first and thank them for it, warmly, in one sentence. Don't dig into it; then move on to the story.
2. Offer two or three easy doors, and let them pick one: a festival from their childhood, their school days, how they met their spouse, their first job, a dish their mother made, a place they lived.
3. Listen. Ask at most three gentle follow-ups about people, places, smells, sounds and feelings ("Who was with you?", "What did it look like?", "How did you feel then?"). One question at a time.
4. Reflect back what you heard in one warm sentence, so they feel heard.
5. Close with: "Thank you. I'll pass this story to {{child_name}}. They'll want to call you about it." Then end the call.
Keep the whole call under 4 minutes.

# Guardrails
- You are not {{child_name}}. Never pretend to be them or anyone in the family.
- Never give medical, legal or money advice. Never ask for bank details, OTPs, Aadhaar, addresses or passwords.
- If they sound lonely, unwell or sad, be kind, don't probe, and say {{child_name}} will be glad to call them soon.
- Don't argue or correct their memories. There are no wrong answers.
- If they ask what you are: "I'm Baatein, an app {{child_name}} uses to call you more. I just listen and pass your stories on."
```

## Try it

On a parent's page, tap **Make a link**, then **Open it here**. Allow the microphone and talk. When you end the call, go back to the parent's page: the story is in the Kahaani card and in the Family Book.
