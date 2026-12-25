# Baatein

**Call home more. Talk about more.**

Baatein is a small app that helps you call your parents and grandparents more often, and actually talk about something when you do. It works in 11 Indian languages, so the question you want to ask can reach Amma or Nani in the language they're most comfortable in.

I'm building it for the [Sarvam AI Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon), track *Call Family More*.

<table>
  <tr>
    <td><img src="docs/screenshots/01-welcome.png" width="200" alt="Welcome screen"></td>
    <td><img src="docs/screenshots/04-home.png" width="200" alt="Home with parent cards"></td>
    <td><img src="docs/screenshots/05-question.png" width="200" alt="This week's question in English and Tamil"></td>
  </tr>
  <tr>
    <td align="center">Welcome</td>
    <td align="center">Your people</td>
    <td align="center">This week's question</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/02-profile.png" width="200" alt="Profile with language choice"></td>
    <td><img src="docs/screenshots/03-add-parent.png" width="200" alt="Adding a parent"></td>
    <td></td>
  </tr>
  <tr>
    <td align="center">Pick your language</td>
    <td align="center">Add Amma</td>
    <td></td>
  </tr>
</table>

A full demo video is coming at the end of the hackathon.

## Why

A lot of us live in a different city from our parents. The calls still happen, but they shrink into the same three lines: *saaptiya? aama. vera enna?* Ten minutes later you hang up knowing nothing new about them.

Two things get in the way:

1. **Not knowing what to say.** Asking something deeper ("what was your first job like?") feels odd out of nowhere, so we don't.
2. **Language.** Plenty of us think in English now, while Amma, Appa and especially our grandparents are at home in Tamil, Telugu, Bengali or Punjabi. You know what you want to ask, but not how to say it naturally in their language.

Baatein tries to fix both with very little effort on your side: one good question a week, shown in your language and theirs, and read out loud so you can hear how to say it.

## What it does today

- **Your profile.** Just a name and the language you think in. No password; your login stays on your phone.
- **Your people.** Add Amma, Appa, Dadi, Nani and others with their number, their language, and a weekly call slot ("Sundays at 10:30 AM").
- **This week's question.** Each person gets one question at a time from a ladder of 40, in four levels:
  - **Everyday:** "What did you cook today?"
  - **Memory:** "What was the first film you saw in a theatre?"
  - **Meaning:** "What are you most proud of?"
  - **Legacy:** "Which family recipe should never be lost?"

  Every two conversations unlock the next level. A grandparent won't get "What was I like as a baby?", and nobody gets the same question twice.
- **Two languages at once.** The question shows in your language, and underneath in theirs. The translation is told who is talking to whom (a child to their mother, say), so it comes out the way you'd actually say it on a call. For Tamil that's *இன்னைக்கு என்ன சமைச்சீங்க?*, not a textbook sentence.
- **Listen.** Tap to hear the question spoken in either language.
- **Talked about.** A running list of what you've already covered with each person.
- **Before you call:** two quick guesses, how awkward it'll feel and how happy they'll be (1–10). Then one tap opens the phone's dialer.
- **After the call:** say how it actually went, and optionally record a short voice note ("Amma told me about her first school"). Saaras turns it into text, in whatever language you spoke, and Sarvam 105B pulls out the story and suggests something to ask next time.
- **How it went:** your guess next to what really happened, plus the story and the follow-up. If you close the app mid-way, the parent's page reminds you to finish the check-in.

## What's coming before 30 Dec

- **Kahaani Call:** an optional weekly voice call to your parent, in their language, that gently collects their life stories. It says clearly that it's an AI and only shares a story with you once they've agreed.
- **Family Book:** the stories collected over time, in both languages.
- A live link and a demo video.

## Sarvam AI in Baatein

| Product | Used for | Status |
| --- | --- | --- |
| **Sarvam 105B** (`sarvam-105b`) | Context-aware translation of each question, and pulling the story and a follow-up out of the voice note | Live |
| **Mayura** (`mayura:v1`) | Backup translator if Sarvam 105B is unavailable | Live |
| **Bulbul v4** (`bulbul:v4-flash`) | Speaking the question aloud, one voice per language | Live |
| **Saaras v4** (`saaras:v4`) | Turning the after-call voice note into text (codemix mode, language auto-detected) | Live |
| **Samvaad** (Voice Agents) | The Kahaani Call | Planned |

## Languages

Hindi (हिन्दी), Tamil (தமிழ்), Telugu (తెలుగు), Kannada (ಕನ್ನಡ), Malayalam (മലയാളം), Bengali (বাংলা), Marathi (मराठी), Gujarati (ગુજરાતી), Punjabi (ਪੰਜਾਬੀ), Odia (ଓଡ଼ିଆ) and English.

You and each parent can pick a different one.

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

Errors always look like `{ "error": { "code", "message", "fields"? } }`:
- **400:** bad input, with a message for each field.
- **401:** missing or invalid login token.
- **404:** anything that isn't yours (it looks the same as something that doesn't exist).
- **503:** Sarvam is unavailable.

## Progress

| Day | What happened |
| --- | --- |
| 25 Dec | App and server set up, profiles and parents, the question ladder, translation with Sarvam 105B and Mayura, voice with Bulbul |
| 25 Dec (evening) | Before/after the call, voice note with Saaras, story notes with Sarvam 105B |
| 27–29 Dec | Kahaani Call, Family Book, live link, demo video |
