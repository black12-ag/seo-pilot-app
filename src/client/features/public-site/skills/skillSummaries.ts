const MAX_DESCRIPTION = 155;
const PREFIX = "Free skill for Claude Code, Codex and SEO Pilot: ";

// What each built-in skill does, short enough to follow PREFIX in a search
// result. A skill without a line here falls back to its own first sentence.
const summaries: Record<string, string> = {
  "ai-prompt-research":
    "find the questions people ask AI about your market and which sites the answers cite.",
  "ai-visibility-audit":
    "audit how your brand shows up in AI answers and get the few changes most likely to earn a mention.",
  "competitive-landscape":
    "map market leaders, winning content themes, keyword coverage, backlinks and strategic gaps.",
  "competitor-analysis":
    "study one competitor's content themes, keywords, backlinks and gaps.",
  "competitor-movement":
    "report what changed for your competitors, split into free signals and what needs a paid key.",
  "content-brief-from-gaps":
    "write a content brief from AI-visibility gaps and Search Console queries with no strong page.",
  "gsc-quick-wins":
    "find Search Console queries at positions 5-20, the page that ranks, and the fix. No paid key.",
  "keyword-clustering":
    "group keywords by intent and map each group to an existing or proposed page.",
  "keyword-research":
    "find keyword opportunities from seed topics and save the promising ones. Volume needs a paid key.",
  "link-prospecting":
    "find link prospects, look for a contact path and draft outreach from backlink signals.",
  "local-seo":
    "audit your local pages. Google Business Profile and Maps rankings need a DataForSEO key.",
  "seo-audit":
    "audit a website and get a short, data-backed report on the few changes most likely to grow traffic.",
  "seo-coach":
    "a friendly coach that explains SEO Pilot's workflows and recommends your next step.",
  "seo-project-setup":
    "save your site's scope, goals, competitors and key pages as shared context for later work.",
  "weekly-brief":
    "a short weekly brief of Search Console movers, audit changes, AI mentions and three actions.",
};

type Skill = { name: string; description: string };

// Skill descriptions also tell agents when to run them ("Use when…"). Search
// results only need the first sentence, cut at a word when it is still long.
function firstSentence(description: string) {
  const sentence = description.split(/(?<=\.)\s/)[0];
  if (sentence.length <= MAX_DESCRIPTION) return sentence;
  const cut = sentence.slice(0, MAX_DESCRIPTION);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,\s]+$/, "")}…`;
}

/** One line on what the skill does, for lists such as llms.txt. */
export function skillSummary(skill: Skill) {
  const summary = summaries[skill.name];
  if (!summary) return firstSentence(skill.description);
  return summary.charAt(0).toUpperCase() + summary.slice(1);
}

/** The skill page's search description: at most 155 characters. */
export function skillSearchDescription(skill: Skill) {
  const summary = summaries[skill.name];
  return summary ? `${PREFIX}${summary}` : firstSentence(skill.description);
}
