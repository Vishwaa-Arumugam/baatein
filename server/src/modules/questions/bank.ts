import type { Audience } from "@baatein/contracts";

export type BankQuestion = {
  /** Never change a slug once it's been used: it's how we know a row is the same question. */
  slug: string;
  level: 1 | 2 | 3 | 4;
  theme: string;
  textEn: string;
  audience?: Audience;
};

// Synced into the `questions` table every time the server starts.
// To add a question: add a line, restart the server. To retire one: delete its line.
// Order within a level is the order parents receive them.
export const QUESTION_BANK: readonly BankQuestion[] = [
  // Level 1 · Everyday: easy, low-stakes, gets the conversation going.
  { slug: "l1-cooked-today", level: 1, theme: "food", textEn: "What did you cook or eat today?" },
  { slug: "l1-best-of-week", level: 1, theme: "daily", textEn: "What was the best part of your week?" },
  { slug: "l1-watching", level: 1, theme: "daily", textEn: "What are you watching on TV these days?" },
  { slug: "l1-neighbours", level: 1, theme: "daily", textEn: "What's the latest news from the neighbours?" },
  { slug: "l1-morning", level: 1, theme: "daily", textEn: "What does your morning look like these days?" },
  { slug: "l1-laughing", level: 1, theme: "daily", textEn: "What made you laugh recently?" },
  { slug: "l1-season-dish", level: 1, theme: "food", textEn: "Which dish do you most enjoy making this season?" },
  { slug: "l1-who-you-met", level: 1, theme: "daily", textEn: "Who did you meet or talk to this week?" },
  { slug: "l1-free-day", level: 1, theme: "daily", textEn: "If you had a free day tomorrow, how would you spend it?" },
  { slug: "l1-garden", level: 1, theme: "daily", textEn: "Is anything growing on the balcony or in the garden right now?" },

  // Level 2 · Memory: stories from their past.
  { slug: "l2-childhood-festival", level: 2, theme: "festivals", textEn: "What was your favourite festival as a child, and how did your family celebrate it?" },
  { slug: "l2-first-film", level: 2, theme: "childhood", textEn: "What was the first film you saw in a theatre? Who did you go with?" },
  { slug: "l2-school", level: 2, theme: "childhood", textEn: "What was your school like? Who was your favourite teacher?" },
  { slug: "l2-childhood-home", level: 2, theme: "childhood", textEn: "Describe the house you grew up in. What was your favourite corner of it?" },
  { slug: "l2-mothers-dish", level: 2, theme: "food", textEn: "Which dish did your mother make that you still miss?" },
  { slug: "l2-first-salary", level: 2, theme: "work", textEn: "What was your first job or first salary, and what did you do with it?" },
  { slug: "l2-childhood-games", level: 2, theme: "childhood", textEn: "What games did you play as a child, and with whom?" },
  { slug: "l2-wedding-day", level: 2, theme: "love", textEn: "What do you remember most about the day you got married?" },
  { slug: "l2-me-as-baby", level: 2, theme: "family", audience: "parent", textEn: "What was I like as a baby? Tell me a story about me I might not know." },
  { slug: "l2-my-parent-as-child", level: 2, theme: "family", audience: "grandparent", textEn: "What was my mum or dad like as a child? Any naughty stories?" },

  // Level 3 · Meaning: what their life has meant to them.
  { slug: "l3-most-proud", level: 3, theme: "reflection", textEn: "What are you most proud of in your life?" },
  { slug: "l3-hardest-time", level: 3, theme: "reflection", textEn: "What was the hardest time in your life, and what got you through it?" },
  { slug: "l3-changed-mind", level: 3, theme: "reflection", textEn: "What's something you believed when you were young that you see differently now?" },
  { slug: "l3-who-helped", level: 3, theme: "reflection", textEn: "Who helped you the most in life? Did you ever get to thank them?" },
  { slug: "l3-bravest", level: 3, theme: "reflection", textEn: "What's the bravest thing you've ever done?" },
  { slug: "l3-happiest", level: 3, theme: "reflection", textEn: "When in your life were you the happiest?" },
  { slug: "l3-leaving-home", level: 3, theme: "reflection", textEn: "Did you ever have to leave a place you loved? What was that like?" },
  { slug: "l3-from-your-parents", level: 3, theme: "family", textEn: "What did you learn from your own parents that you still carry with you?" },
  { slug: "l3-still-want-to-do", level: 3, theme: "reflection", textEn: "Is there something you've always wanted to do but haven't done yet?" },
  { slug: "l3-raising-us", level: 3, theme: "family", audience: "parent", textEn: "What was the hardest part of raising us? And the best part?" },

  // Level 4 · Legacy: what they want to pass on.
  { slug: "l4-grandchildren-know", level: 4, theme: "wisdom", textEn: "What do you want your grandchildren to know about you?" },
  { slug: "l4-advice-my-age", level: 4, theme: "wisdom", textEn: "What advice would you give me at my age?" },
  { slug: "l4-remembered", level: 4, theme: "wisdom", textEn: "How would you like to be remembered?" },
  { slug: "l4-family-recipe", level: 4, theme: "food", textEn: "Which family recipe should never be lost? Will you teach it to me?" },
  { slug: "l4-family-story", level: 4, theme: "family", textEn: "What's a family story that should be passed down?" },
  { slug: "l4-life-well-lived", level: 4, theme: "wisdom", textEn: "What do you think makes a life well lived?" },
  { slug: "l4-letter-younger-self", level: 4, theme: "wisdom", textEn: "If you could write a letter to your younger self, what would it say?" },
  { slug: "l4-tradition-to-keep", level: 4, theme: "festivals", textEn: "Which family tradition would you most like us to keep alive?" },
  { slug: "l4-hope-for-me", level: 4, theme: "family", audience: "parent", textEn: "What do you hope for me in the years ahead?" },
  { slug: "l4-family-future", level: 4, theme: "family", audience: "grandparent", textEn: "What do you wish for our family's future?" },
];
