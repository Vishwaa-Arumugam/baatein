# Baatein

A voice-first app that helps people call their parents more often and have deeper conversations, in Indian languages. Built for the Sarvam AI Year-End Hackathon (track: Call Family More).

## Structure

- `app/`: mobile app (React Native, Expo, TypeScript)
- `server/`: backend (Node.js, Hono, Sarvam `sarvamai` SDK). Holds the Sarvam API key.

## Run it

Backend:

```bash
cd server
cp .env.example .env   # add your Sarvam API key
npm install
npm run dev            # http://localhost:8787/health
```

Mobile app (install **Expo Go** on your phone, same Wi-Fi as the laptop):

```bash
cd app
npm install
npm start              # scan the QR code with Expo Go
```
