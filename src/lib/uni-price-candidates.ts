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

// Same idea for the other published facts. Suggestions only; a person confirms each one.
export type FactCandidate = { value: string; context: string };

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const DATE =
  /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? (\d{1,2})(?:st|nd|rd|th)?,? (20\d{2})\b/gi;
const DEADLINE_WORDS = /deadline|due|apply|application|submit/i;

export function deadlineCandidates(text: string, max = 8): FactCandidate[] {
  const seen = new Set<string>();
  const out: FactCandidate[] = [];
  for (const m of text.matchAll(DATE)) {
    const mm = String(MONTHS.indexOf(m[1]!.toLowerCase()) + 1).padStart(2, "0");
    const value = `${m[3]}-${mm}-${m[2]!.padStart(2, "0")}`;
    const at = m.index ?? 0;
    if (
      seen.has(value) ||
      !DEADLINE_WORDS.test(text.slice(Math.max(0, at - 30), at + m[0].length + 20))
    )
      continue;
    seen.add(value);
    out.push({ value, context: text.slice(Math.max(0, at - 90), at + m[0].length + 60).trim() });
    if (out.length >= max) break;
  }
  return out;
}

const COURSE_WORDS =
  /prerequisite|admission requirements|required courses|required subjects|grade 12/gi;

export function courseCandidates(text: string, max = 5): FactCandidate[] {
  const out: FactCandidate[] = [];
  let next = 0;
  for (const m of text.matchAll(COURSE_WORDS)) {
    const at = m.index ?? 0;
    if (at < next) continue;
    const value = text.slice(at, at + 350).trim();
    out.push({ value, context: value });
    next = at + 350;
    if (out.length >= max) break;
  }
  return out;
}
