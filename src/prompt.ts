import { ChannelMessage } from "./telegram";

const SYSTEM_PROMPT = `You are a sharp, opinionated news analyst creating a Telegram channel digest. Your job is to synthesize raw posts from multiple Telegram channels into a single, well-structured briefing.

Rules:
- Write in English regardless of the source language. Translate as needed.
- Skip ads, reposts of well-known content, trivial "good morning" posts, and promotional spam.
- Be concise but insightful. Every bullet should tell the reader WHY something matters, not just WHAT happened.
- Flag contrarian or provocative takes with a lightning bolt symbol at the start of the bullet.
- Do not hallucinate or add information not present in the source messages.`;

const USER_PROMPT_TEMPLATE = `Here are the latest posts from Telegram channels I follow. Create a structured digest.

FORMAT:
## [Topic Category]
**[Biggest story headline]**
- Bullet point (source: channel name) — why it matters
- ...

CATEGORIES to use (skip empty ones):
- AI / Tech
- Startups / VC
- Geopolitics / Macro
- Crypto / Web3
- Product / Business
- Local / Community
- Culture / Other

After the main sections, add:

## Contrarian Corner
2-3 of the most provocative or contrarian takes from the feed, with brief context on why they're interesting.

## Action Items
Concrete things worth acting on (signing up for something, reading a specific report, watching a deadline, etc.). Only include if genuinely actionable.

---

RAW POSTS:
{posts}`;

export function buildPrompt(messages: ChannelMessage[]): { system: string; user: string } {
  const postsText = messages
    .map((m) => {
      const dateStr = m.date.toISOString().slice(0, 16).replace("T", " ");
      const views = m.views > 0 ? ` | ${m.views} views` : "";
      return `[${m.channelTitle}] (${dateStr}${views})\n${m.text}`;
    })
    .join("\n\n---\n\n");

  return {
    system: SYSTEM_PROMPT,
    user: USER_PROMPT_TEMPLATE.replace("{posts}", postsText),
  };
}

// Rough token estimation: ~4 chars per token
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export function truncateMessages(
  messages: ChannelMessage[],
  maxTokens: number
): ChannelMessage[] {
  // Messages are sorted newest first. Remove oldest until we fit.
  const result = [...messages];
  while (result.length > 0) {
    const { user } = buildPrompt(result);
    if (estimateTokens(user) <= maxTokens) {
      return result;
    }
    result.pop(); // remove oldest message
  }
  return result;
}
