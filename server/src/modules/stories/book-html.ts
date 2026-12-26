import type { Story } from "../../domain/models.js";

type BookInput = { parentName: string; relation: string; userName: string; language: string; stories: readonly Story[] };

/** The Family Book as one simple, printable HTML page. Document AI translates this file as a whole. */
export function familyBookHtml({ parentName, userName, language, stories }: BookInput): string {
  const pages = [...stories].reverse().map(storyPage).join("\n");
  return `<!doctype html>
<html lang="${escape(language.split("-")[0] ?? "en")}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(parentName)}'s Family Book</title>
<style>
  body { font-family: Georgia, "Noto Serif", serif; background: #FFF8F1; color: #2A1E17; max-width: 640px; margin: 0 auto; padding: 32px 20px; line-height: 1.6; }
  h1 { color: #C2461B; margin-bottom: 4px; }
  .subtitle { color: #6E5D52; margin-top: 0; }
  article { background: #fff; border: 1px solid #EFE3D8; border-radius: 16px; padding: 20px; margin: 20px 0; }
  h2 { font-size: 1.2em; margin: 0 0 8px; }
  .date { color: #6E5D52; font-size: 0.85em; }
</style>
</head>
<body>
<h1>${escape(parentName)}'s Family Book</h1>
<p class="subtitle">Stories ${escape(parentName)} shared with ${escape(userName)}, one phone call at a time.</p>
${pages}
</body>
</html>
`;
}

function storyPage(story: Story): string {
  const title = story.title ?? "A memory";
  const paragraphs = story.text
    .split(/\n\s*\n/)
    .map((paragraph) => `<p>${escape(paragraph.trim())}</p>`)
    .join("\n");
  return `<article>
<h2>${escape(title)}</h2>
<p class="date">${story.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
${paragraphs}
</article>`;
}

function escape(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
