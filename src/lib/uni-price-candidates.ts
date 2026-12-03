// Pulls dollar amounts that look like tuition out of a page's text, with the sentence around each.
// shortcut: keyword match is a loose 40-char window, so a neighbouring line can leak in; fine because a person reviews every suggestion.
// Suggestions only: a person confirms the right row, student type and year before publishing.
export type PriceCandidate = { amount: number; context: string };

export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");
}

const MONEY = /\$\s?(\d{1,3}(?:,\d{3})+|\d{3,6})(\.\d{2})?/g;
const NEARBY = /tuition|per credit|credit|fees|computer science|cost|first.year/i;

export function priceCandidates(text: string, max = 8): PriceCandidate[] {
  const seen = new Set<number>();
  const out: PriceCandidate[] = [];
  for (const m of text.matchAll(MONEY)) {
    const amount = Number(`${m[1]!.replace(/,/g, "")}${m[2] ?? ""}`);
    if (amount < 1000 || amount > 60000 || seen.has(amount)) continue;
    const at = m.index ?? 0;
    const context = text.slice(Math.max(0, at - 90), at + m[0].length + 60).trim();
    if (!NEARBY.test(text.slice(Math.max(0, at - 40), at + m[0].length + 20))) continue;
    seen.add(amount);
    out.push({ amount, context });
    if (out.length >= max) break;
  }
  return out;
}
