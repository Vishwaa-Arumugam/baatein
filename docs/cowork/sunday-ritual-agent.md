# Baatein × Sarvam Cowork: the Sunday ritual agent

[Sarvam Cowork](https://docs.sarvam.ai/cowork/overview) is Sarvam's agent workspace. You describe a job in plain English, connect your tools (Gmail, Calendar and so on), and it runs on a schedule. It has no public API, so this agent lives in your Sarvam workspace rather than in Baatein's code. This file is its full setup, so anyone can recreate it.

## What it does

Every Sunday at 9 AM, it sends you one short email:

- a reminder that this is your weekly call time,
- one gentle opener for the call, in English and in your parent's language,
- a one-line nudge back to Baatein for this week's question.

It never calls anyone, and it never writes to your parent. Like the rest of Baatein, it's a nudge towards *your* call, and it's meant to become unnecessary once the call is a habit.

## Set it up (about 5 minutes)

1. Open **Cowork** at [indus.sarvam.ai/indus](https://indus.sarvam.ai/indus) and sign in with your Sarvam account.
2. In **Connectors**, connect **Gmail**, so it can email you. Optionally connect **Google Calendar** too, so it can see if your Sunday is already packed.
3. Go to **Agents → New agent** and name it **Baatein Sunday ritual**.
4. Paste the instructions below, and fill in the three lines at the top.
5. In **Scheduled Tasks**, run it **every Sunday at 9:00 AM IST**.
6. Click **Run now** once to see the email.

## Agent instructions

```text
About me:
- My name: <your name>
- I call: <Amma / Appa / Paati …>, who is most at home in <Tamil / Hindi / …>
- My usual call time: <Sunday 10:30 AM>

Every Sunday morning, email me (only me) one short message with the subject
"Your Sunday call with <name>".

In the email:
1. One warm line reminding me it's my weekly call time. No guilt, no streaks, no "you haven't called".
2. One easy, specific opener I could use to start the call, suited to this week (a festival, the season,
   the weather, something in the news that a parent would enjoy talking about). Write it in English, and
   underneath, in <their language>, the way a child would naturally say it to their parent on the phone
   (respectful, spoken, not textbook).
3. One line: "This week's question is waiting in Baatein."

If Google Calendar shows I'm busy at my usual call time, suggest one other free slot that day.
Keep the whole email under 120 words. Never contact anyone except me.
```

## Why it's built this way

- **It doesn't replace anything.** It nudges you towards your own call. Baatein's goal is human call minutes, so the agent only ever talks to you.
- **It shares the app's tone:** warm, no guilt and no streak pressure. Nagging adds guilt and leaves the real belief alone. Baatein deals with the belief ("the call will be awkward") inside the app.
- **It's easy to switch off.** Pause or delete it in Cowork whenever the Sunday call has become a habit. That's the point.
