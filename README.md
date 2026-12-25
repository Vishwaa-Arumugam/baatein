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

Table definitions live in `server/src/adapters/persistence/postgres/schema.ts`. After changing them, run `npm run db:generate -w server -- --name <what-changed>`, then both migrate commands. `npm run db:studio -w server` opens a browser view of the data.

## API (`/api/v1`)

| Method | Path | Auth | What it does |
| --- | --- | --- | --- |
| GET | `/health` (no prefix) | no | Server and database status |
| POST | `/users` | no | Create a profile; returns a login token |
| GET / PATCH | `/me` | yes | View or edit your profile |
| GET / POST | `/parents` | yes | List or add parents |
| GET / PATCH / DELETE | `/parents/:id` | yes | View, edit or remove one parent |

Auth is `Authorization: Bearer <token>`. Errors look like `{ "error": { "code", "message", "fields"? } }`, with 400 for bad input, 401 for a missing or invalid token, and 404 for anything that isn't yours.
