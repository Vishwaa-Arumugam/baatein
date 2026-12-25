# Baatein

A voice-first app that helps people call their parents more often and have deeper conversations, in Indian languages. Built for the Sarvam AI Year-End Hackathon (track: Call Family More).

## Structure

An npm workspace with three packages:

- `app/`: mobile app (React Native, Expo Router, TanStack Query). Screens live in `app/src/app/`.
- `server/`: API (Node.js, Hono, Drizzle + Postgres, Sarvam `sarvamai` SDK). Holds the Sarvam API key.
- `contracts/`: validation rules and API types shared by both, so the phone and server check data the same way.

## Run it

Database (local Homebrew Postgres 18 on port **5433**, because Docker uses 5432):

```bash
brew services start postgresql@18
createdb -p 5433 baatein        # app data
createdb -p 5433 baatein_test   # throwaway data for tests
```

Install everything once, from the repo root:

```bash
npm install
cp server/.env.example server/.env   # add your Sarvam API key
npm run db:migrate -w server         # create tables in baatein
npm run db:migrate:test -w server    # create tables in baatein_test
```

Then, in two terminals from the repo root:

```bash
npm run server   # API on http://localhost:8787 (prints the address your phone uses)
npm run app      # scan the QR code with Expo Go; press w for the web version
```

The phone and laptop must be on the same Wi-Fi. The app finds the server automatically; to point it somewhere else, set `EXPO_PUBLIC_API_URL`.

Checks: `npm test` (API tests against `baatein_test`) and `npm run typecheck`.

Questions live in `server/src/modules/questions/bank.ts` (4 levels: Everyday, Memory, Meaning, Legacy). The server copies them into the database every time it starts, so to add one, add a line and restart. Every 2 conversations with a parent unlock their next level.

### Language and voice (Sarvam)

Each question is shown and read aloud in **your** language (from your profile), plus in the parent's language when it's different, so you know how to say it to them.

- **Translation:** `sarvam-105b`, with reasoning off. It's told who is speaking to whom (an adult child to their mother, father or elder), so it uses natural, respectful spoken language instead of a literal translation. English never calls Sarvam.
- **Backup translation:** Mayura (`mayura:v1`, `modern-colloquial` mode) takes over if Sarvam 105B fails. Set `TRANSLATOR=mayura` in `server/.env` to make Mayura the main translator instead (it mixes in more English words, like "cook").
- **Voice:** Bulbul `bulbul:v4-flash`, with one warm voice per language (see `server/src/adapters/sarvam/speech.ts`). If a voice is ever rejected, it falls back to `bulbul:v3`.
- **Credits are spent once:** each translation is saved in `question_translations`. Audio is made only when someone presses Listen, then saved under `server/storage/` and reused.
- **No key?** Questions stay in English and Listen explains that voice is off.
- **Tests never call Sarvam:** `USE_FAKES=true` is forced in `vitest.config.ts`, and the server refuses to run tests without it.

Table definitions live in `server/src/adapters/persistence/postgres/schema.ts`. After changing them, run `npm run db:generate -w server -- --name <what-changed>`, then both migrate commands. `npm run db:studio -w server` opens a browser view of the data.

## API (`/api/v1`)

| Method | Path | Auth | What it does |
| --- | --- | --- | --- |
| GET | `/health` (no prefix) | no | Server and database status |
| POST | `/users` | no | Create a profile; returns a login token |
| GET / PATCH | `/me` | yes | View or edit your profile |
| GET / POST | `/parents` | yes | List or add parents |
| GET / PATCH / DELETE | `/parents/:id` | yes | View, edit or remove one parent |
| GET | `/parents/:id/questions/current` | yes | This week's question for that parent, plus level progress |
| POST | `/parents/:id/questions/:entryId/talked` | yes | Mark it talked about; returns the next question |
| POST | `/parents/:id/questions/:entryId/skip` | yes | "Try another"; returns a different question |
| GET | `/parents/:id/questions/talked` | yes | Questions already talked about, newest first |
| POST | `/parents/:id/questions/:entryId/audio` | yes | Body `{ "for": "me" \| "parent" }`; returns `{ url }` of the spoken question |
| GET | `/media/audio/…mp3` (no prefix) | no | Generated audio files |

Auth is `Authorization: Bearer <token>`. Errors look like `{ "error": { "code", "message", "fields"? } }`, with 400 for bad input, 401 for a missing or invalid token, and 404 for anything that isn't yours.
