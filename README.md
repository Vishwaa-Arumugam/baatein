# Baatein

**Call home more. Talk about more.**

Baatein helps you call your parents and grandparents more often, and actually talk about something when you do. It works in 11 Indian languages, so the question you want to ask reaches Amma or Paati in the language she's most at home in.

It is not an AI that talks to your parents for you. It's the opposite. Baatein is there to help you have that call yourself, and it gets out of the way as you get better at it. The aim is that one day you don't need it at all.

Built for the [Sarvam AI Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon), track *Call Family More*.

**Try it live in your browser:** link coming shortly (deploying to Render). Works best in a phone-sized window. Calling opens your dialer only in the mobile app; on the web it goes straight to the check-in.

<table>
  <tr>
    <td><img src="docs/screenshots/05-question.png" width="200" alt="This week's question in English and Tamil"></td>
    <td><img src="docs/screenshots/06-before-call.png" width="200" alt="Guessing how the call will go"></td>
    <td><img src="docs/screenshots/07-check-in.png" width="200" alt="Checking in after the call with a voice note"></td>
  </tr>
  <tr>
    <td align="center">1. One good question,<br>in your language and hers</td>
    <td align="center">2. Guess how<br>the call will go</td>
    <td align="center">3. Call, then check in<br>with a voice note</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/08-reveal.png" width="200" alt="Guess versus what actually happened"></td>
    <td><img src="docs/screenshots/09-story.png" width="200" alt="The story Amma shared and a follow-up question"></td>
    <td><img src="docs/screenshots/10-family-book.png" width="200" alt="Amma's Family Book in English and Tamil"></td>
  </tr>
  <tr>
    <td align="center">4. See how wrong<br>the guess was</td>
    <td align="center">5. Keep the story,<br>get a follow-up</td>
    <td align="center">6. Her Family Book,<br>in your language and hers</td>
  </tr>
</table>

The story in screenshot 5 is real model output. A Tamil voice note went through Saaras v4, then Sarvam 105B turned it into the story and the follow-up. A full demo video is coming on the last day.

---

## The problem

Most of us live in a different city from our parents. The calls still happen, but they shrink into the same three lines:

> "Saaptiya?" "Aama." "Vera enna?"

Ten minutes later you hang up knowing nothing new about the people who raised you.

It isn't that we don't care. Ask anyone why they don't call more, or why the calls stay shallow, and the answers sound like this:

- "It'll be awkward. We won't know what to talk about."
- "She's busy, she doesn't really need me to call."
- "I don't know how to ask her about real things."
- "My Tamil isn't good enough for a proper conversation." (Or Telugu, or Bengali. Many of us think in English now; our grandparents don't.)

There's one more reason: we forget. That's the easy one, and every reminder app already solves it. The others are about what we *believe* the call will be like, and those beliefs turn out to be wrong.

## The psychology behind Baatein

### It's a forecasting error, not a lack of love

A run of careful experiments, most of them preregistered, has looked at exactly this. People predict how a conversation will go, have it, then report how it actually went. The predictions are consistently too pessimistic:

| What we believe | What the research found | Source |
| --- | --- | --- |
| "A call will be awkward; a text is safer." | Voice builds stronger bonds than text, with **no** more awkwardness. People still expect voice to be worse, and pick text. | [Kumar & Epley 2021, *J. Exp. Psychology: General*](https://doi.org/10.1037/xge0000962) |
| "She won't care that much that I called." | People **underestimate how much others appreciate being reached out to**, and the gap is bigger the more distant the tie. *Baatein's appreciation echo lets you hear it from her.* | [Liu, Rim, Min & Min 2023, *JPSP*](https://doi.org/10.1037/pspi0000402) |
| "Deep questions will be uncomfortable." | Deep conversations feel less awkward and more connecting than predicted, so people stay "overly shallow". | [Kardas, Kumar & Epley 2022, *JPSP*](https://doi.org/10.1037/pspa0000281) |
| "They probably don't enjoy talking to me." | People underestimate how much others like them after a conversation (the "liking gap"). | [Boothby et al. 2018, *Psychological Science*](https://doi.org/10.1177/0956797618783714) |

Family is a special case. Closeness with family tends to hold even with little contact, while friendships fade ([Roberts & Dunbar 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4626528/)). So with parents the problem usually isn't *how often*; it's *how deep*. The calls happen; nothing gets said.

### Fix the belief, not the willpower

Allen Carr's *Easy Way* doesn't give smokers willpower. It removes the belief that cigarettes give them something, and it has held up in randomised trials ([Tobacco Control 2019](https://doi.org/10.1136/tobaccocontrol-2018-054243)). Baatein applies the same idea to calling home.

Nagging ("You haven't called Amma in 9 days!") adds guilt and leaves the belief alone. What changes a belief is **seeing it be wrong, in your own life, over and over**. So the core of Baatein is simple. Before each call you write down what you expect. After the call you write down what happened. Then the app puts the two side by side.

### What actually helps a conversation

| Idea | Evidence | Where it shows up in Baatein |
| --- | --- | --- |
| **Go deeper gradually.** Closeness grows when questions escalate step by step, not when you jump to the big ones. | The "36 questions" study ([Aron et al. 1997](https://doi.org/10.1177/0146167297234003)); StoryCorps' [Great Questions](https://storycorps.org/participate/great-questions/) | The question ladder: Everyday → Memory → Meaning → Legacy |
| **Ask elders about their lives.** Life review and reminiscence reduce depression in older adults. | Meta-analysis of 128 studies, depression g≈0.57 ([Pinquart & Forstmeier 2012](https://doi.org/10.1080/13607863.2011.651434)) | Levels 2–4, and the Kahaani Call |
| **Short, warm phone calls matter.** Briefly trained young volunteers calling older adults for 4 weeks reduced their loneliness, depression and anxiety. | RCT, n=240 ([Kahlon et al. 2021, *JAMA Psychiatry*](https://doi.org/10.1001/jamapsychiatry.2021.0113)) | The whole product. The call is the intervention. |
| **Knowing family stories is good for the next generation.** | "Do You Know?" scores correlate with children's self-esteem and resilience (correlational) ([Duke et al. 2008](https://doi.org/10.1037/0033-3204.45.2.268)) | Stories kept from every call, and the Family Book |
| **Tie it to a moment.** If-then plans ("after Sunday breakfast, I call Amma") make follow-through much more likely. | d≈0.65 ([Gollwitzer & Sheeran 2006](https://doi.org/10.1016/S0065-2601%2806%2938002-1)) | The weekly call slot for each person |

And why it matters at all: across 148 studies, stronger social connection goes with a 50% higher chance of survival ([Holt-Lunstad et al. 2010](https://doi.org/10.1371/journal.pmed.1000316)).

## How Baatein works: Forecast → Call → Reveal → Deepen

1. **A ritual.** Each person gets a weekly slot ("Sundays at 10:30"). *Built.*
2. **One good question.** Every week Baatein picks one question from a 40-question ladder. It's shown in your language, and in theirs so you know how to say it. Tap to hear it spoken. The translation is told who is talking to whom (a child to their mother), so it comes out the way you'd actually say it on a call, with the respectful form and the right grammar for her. *Built.*
3. **Forecast.** Before calling, two taps: *How awkward will it be? How happy will Amma be that you called?* (1–10). *Built.*
4. **Call.** One tap opens your phone's dialer. The call itself is a normal phone call between two people. Baatein is not on it. *Built.*
5. **Check in.** Afterwards: how awkward was it really, how happy did she seem, and did you ask the question? Optionally, a 30-second voice note in any language ("Amma told me about cooking on a wood stove in Madurai"). Saaras transcribes it, and Sarvam 105B pulls out the story and suggests what to ask next time. *Built.*
6. **Reveal.** Your guess next to reality: *"You guessed 7, it was 2. Easier than you expected."* Over time it adds up: *"Calls with Amma have felt easier than you feared 4 of 5 times."* *Built.*
7. **Deepen.** Each conversation unlocks deeper questions: two talks move you up a level. The next question **follows on from what she just told you**: Token Factory embeddings pick, among the questions at your level, the one closest in meaning to her story. Sarvam Prism decides which stories are worth keeping, and they go into her **Family Book**. *Built.*
8. **Keep.** In the Family Book you can also *tell* a story ("Amma told me about her first train journey"), and Sarvam Dictate writes it up as a page. One tap makes the whole book, and Sarvam Document AI translates it into her language, so she can read her own stories in Tamil and the grandchildren can read them in English. *Built.*

## The end goal: you replace the AI

Most "AI for families" products go one way: the AI does more, and you do less. One app on the Play Store literally says *"Too busy to call? Our AI calls your parents for you."*

Baatein goes the other way. **The AI is training wheels. You are meant to outgrow it.**

There's a reason to be careful here. A large randomised study by MIT and OpenAI found that heavier voluntary use of a chatbot went with *more* loneliness, not less ([Fang et al. 2025](https://arxiv.org/abs/2503.17473)). An AI that becomes the relationship is the wrong product. An AI that hands the relationship back to you is the right one.

Teachers call this **scaffolding and fading**: give a lot of support at first, then take it away step by step as the learner can do it alone ([Wood, Bruner & Ross 1976](https://doi.org/10.1111/j.1469-7610.1976.tb00381.x)). That's the design:

| Baatein's support | Early on | As you get better |
| --- | --- | --- |
| **What to ask** | Baatein picks one question a week from the ladder. | The next question follows on from *your own* last call, and the check-in suggests a follow-up in your words ("ask about the wood stove"). *(built)* Then you write your own questions. *(planned)* |
| **How to say it** | Full translation into her language, read aloud. | You hear it **in your own voice** (Content Studio voice cloning, with your consent), so the next step is just saying it yourself. *(built)* Translation becomes a fallback, not a script. *(planned)* |
| **The forecast** | You guess before every call, and see the gap. | Once your last 3 guesses were within a point of reality, Baatein stops asking: *"No need to guess any more."* The belief is fixed, so there's nothing left to correct. *(built)* |
| **The reminder** | A weekly slot, plus an optional Sunday email from a Sarvam Cowork agent. | The ritual is a habit; you switch the agent off. *(built as a Cowork agent, see [docs/cowork](docs/cowork/sunday-ritual-agent.md))* |
| **Kahaani Call** (Amma talks to a Sarvam Voice Agent) | Only to collect a story and **hand it back to you**: "Amma just told Baatein a story. Ask her: … *Call Amma now*." | Fewer Kahaani Calls as your own calls grow. It never pretends to be you. *(built, see [docs/voice-agents](docs/voice-agents/kahaani-agent.md))* |

How we'll measure it:
- **The number that matters is human call minutes per week,** not time spent in the app and not AI minutes.
- **A good month in Baatein is one where you opened it less, and called more.**

## Why India, why now

| Fact | Source |
| --- | --- |
| 35.4 million Indians live overseas, and many more have moved to a different city from their parents. | [MEA](https://www.mea.gov.in/population-of-overseas-indians) |
| Among Indian adults over 60, 37% are lonely. | [Muhammad et al. 2026, LASI data](https://doi.org/10.1186/s12877-026-07316-x) |
| Depression is 44.6% among older adults living alone, against 24.9% among those living with a spouse and children. | [J. Public Health Research 2026](https://doi.org/10.1177/22799036261500514) |
| India is projected to have 230 million older people by 2036. | [IJMR 2026](https://doi.org/10.25259/ijmr_3300_2025) |

The idea has been validated abroad: [Allo](https://allo.care) in the UK and [StoryWorth](https://welcome.storyworth.com/) both help families collect parents' stories. But none of them works in an Indian language. None of them tries to make *your* call easier, either. They either replace the call or turn it into a book. Baatein is built for Indian families, in the languages our parents actually speak.

## Safety and consent

- **The call is yours.** Baatein never joins or records your phone calls. The only recording is the voice note *you* choose to make afterwards.
- **Voice notes stay private.** They're stored only to be transcribed, and never served back out of the server.
- **For the Kahaani Call:**
  - It introduces itself as Baatein in its first sentence, and says who asked it to listen.
  - It never pretends to be the child, and never calls anyone: the parent chooses to open the link and tap.
  - It asks if now is a good time, and the parent can end the call at any moment.
  - It never asks for bank details, OTPs or addresses, and gives no medical or money advice.
  - The story goes only to the child who sent the link, in their Family Book.
- **No medical advice,** and no voice cloning of people who have died.
- **Data stays in India.** Sarvam's models run in India.

## What works today

- **Profiles and people:** your language, then Amma, Appa, Paati, Thatha and others, each with their own language and weekly call slot.
- **The question ladder:** 40 questions across 4 levels. Each person moves at their own pace. Two conversations unlock the next level, and nobody gets the same question twice. Questions are matched to the relation: a grandparent never gets "What was I like as a baby?".
- **Two languages at once,** with Listen buttons in both, in 11 languages.
- **The call loop:** forecast → one-tap dial → check-in with a voice note → reveal, with the story and a follow-up.
- **A gentle reminder to finish a check-in** you left half-way, and a history of what you've already talked about.
- **Fading:** after 3 accurate guesses in a row, the forecast step steps aside.
- **Mood:** if Sarvam Prism hears that she seemed low, the reveal suggests a short call again in the next day or two. That's more human contact, never advice.
- **Threaded questions:** "Picked because, last time: *she cooked with her mother on a wood stove*" → *"Which dish did your mother make that you still miss?"*
- **Family Book:** kept stories, dictated stories and **photos of her handwriting** (a recipe, an old letter, read by Document AI), made into one book and translated into her language.
- **Your own voice:** with consent, the question in her language plays in your cloned voice. Delete it any time.
- **Kahaani Call:** send Amma a link on WhatsApp. She taps one big button and tells a story to a Sarvam Voice Agent, in her language, in her phone's browser (no app, no phone number needed). The story lands in her Family Book and comes back to you with something to ask, and a **Call Amma now** button.
- **Appreciation echo:** if you called Amma in the last two weeks, the Kahaani agent's first question is *"Vishwaa called you on Sunday. How did that call feel for you?"* Her answer comes back to you in her words ("romba santhosham, he asked about my school days"), next to your guess that she wouldn't care much. It's asked once per call, never twice.

## What's next

| | |
| --- | --- |
| **Kahaani Call by phone** | The same agent on a real phone call (Samvaad outbound on a rented number), for parents who don't use links. |
| **More fading** | Write your own questions once you've climbed the ladder; translation as a fallback rather than a script. |
| **Live link and demo video** | On the last day. |

## Sarvam AI in Baatein

| Product | Used for | Status |
| --- | --- | --- |
| **Sarvam 105B** (`sarvam-105b`) | Context-aware translation of each question; pulling the story and a follow-up out of the voice note (structured JSON output) | Live |
| **Token Factory** (`embeddinggemma-2`, `/v2/embeddings`) | Threaded questions: the next question is the one closest in meaning to what she just shared | Live |
| **Sarvam Prism** (`sarvam-prism`, Decisions API) | After a check-in: is there a story worth keeping? How did she seem (warm / okay / low)? | Live |
| **Dictate** | "Tell a story": a spoken memory becomes a titled Family Book page | Live |
| **Document AI** (Parse with Sarvam Vision, and Document Translation) | Reads a photo of Amma's handwritten recipe or an old letter into the Family Book, word for word; translates the whole book into the parent's language | Live |
| **Content Studio** (Instant Voice Cloning) | The question in her language, in *your own* voice (only yours, only with consent) | Live |
| **Cowork** | A Sunday ritual agent that emails you a reminder and an opener ([setup](docs/cowork/sunday-ritual-agent.md)) | Live (in the Sarvam workspace) |
| **Saaras v4** (`saaras:v4`) | Transcribing the after-call voice note (codemix mode, language auto-detected) | Live |
| **Bulbul v4** (`bulbul:v4-flash`) | Reading the question aloud, one voice per language | Live |
| **Mayura** (`mayura:v1`) | Backup translator if Sarvam 105B is unavailable | Live |
| **Voice Agents (Samvaad)** (`@sarvam/voice-agents-sdk`) | The Kahaani Call: Amma talks to a Samvaad agent in her language from a link (web channel). The server keeps the key, hands the SDK a signed session URL, then turns Samvaad's transcript into a Family Book story and a follow-up ([setup](docs/voice-agents/kahaani-agent.md)) | Live |


## Languages

Hindi (हिन्दी), Tamil (தமிழ்), Telugu (తెలుగు), Kannada (ಕನ್ನಡ), Malayalam (മലയാളം), Bengali (বাংলা), Marathi (मराठी), Gujarati (ગુજરાતી), Punjabi (ਪੰਜਾਬੀ), Odia (ଓଡ଼ିଆ) and English. You and each parent can pick a different one.

## How it's built

```
app/        React Native + Expo Router (TypeScript)
server/     Node + Hono API, Postgres via Drizzle, Sarvam via the sarvamai SDK
contracts/  Validation rules and types shared by app and server (zod)
```

- **The phone never sees the Sarvam key.** The app talks to my server, and only the server calls Sarvam.
- **The server is split into layers:** routes → services → repositories. Sarvam, Postgres and file storage sit behind small interfaces, so tests can swap in fakes.
- **Credits are spent once.** Each translation is saved in the database, and audio is generated only when someone taps Listen, then saved and reused. Two taps at the same moment still make a single Sarvam call.
- **It doesn't break when Sarvam can't be reached.** If translation fails (no key, out of credits), the question falls back to English instead of breaking the screen.
- **Voice notes stay private.** They're saved on the server for transcription and never served back out.
- **Tests never call Sarvam.** They run against a separate test database with fake providers, and the server refuses to start in test mode without them.

## Running it locally

You need Node 22+, Postgres, and a Sarvam API key (from indus.sarvam.ai). The key is optional: without it, everything except translation and voice still works.

```bash
# Postgres (I run Homebrew's on port 5433 because Docker already uses 5432)
brew services start postgresql@18
createdb -p 5433 baatein
createdb -p 5433 baatein_test

# Install and set up, from the repo root
npm install
cp server/.env.example server/.env    # put your SARVAM_API_KEY here
npm run db:migrate -w server
npm run db:migrate:test -w server

# Then, in two terminals
npm run server    # API on :8787, also prints the address your phone should use
npm run app       # scan the QR code with Expo Go, or press w for the web version
```

Your phone and laptop need to be on the same Wi-Fi. The app works out the server's address by itself; set `EXPO_PUBLIC_API_URL` to point it somewhere else.

**Run it as one live website** (the web app and the API from one server, as on the live link):

```bash
npm run live                                   # builds the web app, then starts the server on :8787
cloudflared tunnel --url http://localhost:8787 # optional: a public https:// address
```

On a public link, everything that spends Sarvam credits has a per-visitor hourly limit.

**Deploy it for free on Render:** the repo includes [`render.yaml`](render.yaml). In Render, choose **New → Blueprint**, pick this repo and paste your `SARVAM_API_KEY`. It creates the server (which also serves the web app) and a Postgres database, and runs the migrations on every start.

**Checks:**

```bash
npm test             # API and logic tests, against baatein_test with fake Sarvam providers
npm run typecheck
```

**Handy to know:**
- **Questions** live in `server/src/modules/questions/bank.ts`. Add a line and restart; the server syncs the bank into the database on startup.
- **Voices** are picked per language in `server/src/adapters/sarvam/speech.ts`.
- **To use Mayura as the main translator,** set `TRANSLATOR=mayura` in `server/.env`.
- **To change a table,** edit `server/src/adapters/persistence/postgres/schema.ts`, then run `npm run db:generate -w server -- --name what-changed` and both migrate commands.

## API

All routes are under `/api/v1` unless noted, and need `Authorization: Bearer <token>` except for sign-up and health.

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/health` | Server, database and voice status |
| POST | `/users` | Create a profile; returns a login token |
| GET, PATCH | `/me` | Your profile |
| GET, POST | `/parents` | List or add people |
| GET, PATCH, DELETE | `/parents/:id` | One person |
| GET | `/parents/:id/questions/current` | This week's question and level progress |
| POST | `/parents/:id/questions/:entryId/talked` | Mark it done and get the next one |
| POST | `/parents/:id/questions/:entryId/skip` | Get a different question |
| GET | `/parents/:id/questions/talked` | What you've already talked about |
| POST | `/parents/:id/questions/:entryId/audio` | `{ "for": "me" \| "parent" }` → `{ url }` of the spoken question |
| GET | `/media/audio/…` | The audio files themselves |
| POST | `/calls` | Start a call: `{ parentId, questionEntryId?, forecastAwkward, forecastJoy }` |
| GET | `/calls/:id` | The call, and how this parent's calls have gone compared to your guesses |
| POST | `/calls/:id/debrief` | Multipart: `actualAwkward`, `actualJoy`, `askedQuestion`, optional `voiceNote` file |
| GET | `/parents/:id/calls/pending` | A recent call that still needs its check-in |
| GET | `/parents/:id/calls/summary` | How calls have gone vs the guesses, and whether guessing can be skipped |
| GET | `/parents/:id/stories` | The Family Book's stories |
| POST | `/parents/:id/stories/dictate` | Multipart `voiceNote` → a new story page (Dictate) |
| POST | `/parents/:id/stories/photo` | Multipart `photo` → a page read word for word by Document AI (Parse) |
| GET, POST | `/parents/:id/book` | The latest Family Book, or make a new one (translated by Document AI in the background) |
| POST, DELETE | `/me/voice` | Save (multipart `voiceNote` + `consent=true`) or delete your own voice |
| GET, POST | `/parents/:id/kahaani` | The latest Kahaani Call and the story it brought back, or make a new link |
| GET | `/kahaani/:token` | For the parent (no login): the invite in their language, and which agent to talk to |
| GET | `/kahaani/:token/agent/…/url` | The Sarvam SDK's signed session URL, fetched with the key on the server |
| POST | `/kahaani/:token/finish` | `{ interactionId, lines? }` → the story and follow-up, from Samvaad's transcript |

Errors always look like `{ "error": { "code", "message", "fields"? } }`:
- **400:** bad input, with a message for each field.
- **401:** missing or invalid login token.
- **404:** anything that isn't yours (it looks the same as something that doesn't exist).
- **503:** Sarvam is unavailable.

## Progress

| Day | What happened |
| --- | --- |
| 25 Dec | App and server set up, profiles and parents, the question ladder, translation with Sarvam 105B and Mayura, voice with Bulbul |
| 25 Dec (evening) | Forecast → call → check-in → reveal, voice notes with Saaras, story notes with Sarvam 105B |
| 26 Dec | Fading (no more guessing once calibrated), Sarvam Prism, Token Factory threaded questions, Dictate + Document AI Family Book, Content Studio own voice, Cowork Sunday agent |
| 27 Dec | Document AI photo pages, a Render Blueprint for the live link, the demo video |
| 28 Dec | Kahaani Call with Sarvam Voice Agents |
| 29 Dec | Appreciation echo: the agent asks Amma how your last call felt, and her answer comes back to you; demo video with a live Voice Agent call |
