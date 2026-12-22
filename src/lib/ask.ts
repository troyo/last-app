// "Ask anything": answers a plain question using only what is on the phone.
//
// There is no AI model and no internet here. It works like a very fast
// librarian: find the guides most likely to help, open them, and pull out the
// few sentences that best match the question. Because every answer is copied
// from a guide, it can't make things up, and each one links to its source.

import { getChecklists } from './checklists';
import { HAZARDS } from './hazards';
import { fileFor, isDownloaded } from './library';
import { helpText, QUICK_HELP, QuickHelp } from './quick-help';
import { found, search, SYNONYMS, wordScore, wordsOf } from './search';
import { symptomsOf } from './symptoms';

export type Answer = {
  key: string;
  /** Where it came from, shown above the text. */
  from: string;
  title: string;
  /** Numbered steps, when the source is a how-to. */
  steps?: string[];
  /** Or a short passage of plain text. */
  text?: string;
  /** Where "Read the full guide" goes. */
  href: string;
  linkLabel: string;
  /** Only near the question, not an answer to it. Shown as "the closest I have". */
  near?: boolean;
  /** A little more of the source than is shown, for the on-phone AI to read (ask-ai.ts). */
  context?: string;
};

const clean = (html: string) =>
  html
    .replace(/<(script|style|table|figure|sup)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&[a-z]+;|&#\d+;/gi, ' ')
    .replace(/\[\s*\d+\s*\]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?)\]])/g, '$1')
    .replace(/([(\[])\s+/g, '$1')
    .replace(/\(\s*[,;]?\s*\)/g, '')
    .trim();

/**
 * How many of the question's words (or their everyday synonyms) a text mentions. `weak` words
 * (the AI's suggestions, not what the person typed) count for half.
 */
function hits(words: string[], text: string, weak?: Set<string>): number {
  const hay = text.toLowerCase();
  let n = 0;
  for (const w of words) {
    const k = weak?.has(w) ? 0.5 : 1;
    if (found(hay, w)) n += 2 * k;
    else if ((SYNONYMS[w] ?? []).some((alt) => found(hay, alt))) n += k;
  }
  return n;
}

const DO_HEADING =
  /\b(treat|treatment|treating|first aid|management|managing|what to do|how to|steps|care|caring|procedure|method|instructions|remedy|remedies|emergency|response|making|building|preparation|preparing|use|using)\b/i;
const ABOUT_HEADING =
  /\b(cause|causes|classification|types|signs|symptoms|diagnosis|epidemiology|prognosis|pathophysiology|etymology|society|culture|research|statistics|overview|background|definition|terminology|mechanism|risk factors|in animals)\b/i;

type Passage = { heading: string; text: string; score: number };

/** Split a guide into its paragraphs and list items, remembering the heading above each. */
function passagesOf(html: string, words: string[], weak?: Set<string>): Passage[] {
  const out: Passage[] = [];
  let heading = '';
  const blocks = html.match(/<(h[2-4]|p|li)\b[^>]*>[\s\S]*?<\/\1>/gi) ?? [];
  for (const block of blocks) {
    const text = clean(block);
    if (/^<h/i.test(block)) {
      heading = text;
      continue;
    }
    if (text.length < 50) continue;
    let score = hits(words, text, weak) + hits(words, heading, weak) * 0.75;
    if (score === 0) continue;
    // Prefer instructions over background, and skip walls of text.
    if (
      /\b(should|must|do not|don't|never|always|use|keep|place|apply|boil|wash|cover)\b/i.test(text)
    )
      score += 0.75;
    if (/^(see also|references|external links|further reading|history)/i.test(heading)) score -= 3;
    // People asking in an emergency want what to do, not what the thing is.
    if (DO_HEADING.test(heading)) score += 2.5;
    else if (ABOUT_HEADING.test(heading)) score -= 1.5;
    if (/<li\b/i.test(block) && DO_HEADING.test(heading)) score += 0.5;
    if (text.length > 900) score -= 0.5;
    // "A bivouac is a kind of…" explains the word. It does not tell you what to do.
    if (!heading && /^.{0,90}\b(is|are|was|refers to|means)\b (a|an|the|any|one)\b/i.test(text))
      score -= 2;
    // A passage that starts by telling you to do something is what people came for.
    if (
      /^(first|then|next|to \w+|if you|you can|you should|make|put|cut|dig|tie|fill|find|build|use|keep|place|apply|boil|wash|cover|wrap|press|hold|lay|pour|mix|add|take|remove|check|start|stop|never|always|do not|don't)\b/i.test(
        text,
      )
    )
      score += 1.5;
    out.push({ heading, text, score });
  }
  return out;
}

/** Trim a passage to a few whole sentences. */
function shorten(text: string, max = 420): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '));
  return end > 120 ? cut.slice(0, end + 1) : cut.replace(/\s\S*$/, '') + '…';
}

// Words that say nothing about the subject, on top of the ones search already drops.
const LOOSE = new Set(
  'keep use using used make making go going come coming about after before why much many long last lasts thing things something anything everything everyone people year years week weeks month months day days night tonight today now ok okay give tell stay staying one two good best way ways know want happen happens happening wont won don doesn isn can cannot could will still too also some any more most again rule rules put take let safely properly'.split(
    ' ',
  ),
);
/** How much of the question a source has to speak to before it counts as an answer. */
const ENOUGH = 0.55;

// How many cards mention each word: "hurricane" says far more about a question than "water".
const rarity = new Map<string, number>();
function weigh(word: string): number {
  let w = rarity.get(word);
  if (w === undefined) {
    const n = QUICK_HELP.filter((h) => found(helpText(h).toLowerCase(), word)).length;
    w = 1 + Math.log((QUICK_HELP.length + 1) / (n + 1)) / 2;
    rarity.set(word, w);
  }
  return w;
}

/** Does any card or disaster guide speak of this at all, in these words or similar ones? */
const known = (word: string) =>
  QUICK_HELP.some(
    (h) => wordScore(word, helpText(h).toLowerCase(), h.steps.join(' ').toLowerCase()) > 0,
  ) || HAZARDS.some((h) => wordScore(word, `${h.title} ${h.search}`.toLowerCase(), '') > 0);

/** The share of the question's subject (0 to 1) that a title and its text speak to. */
function coverOf(typed: string[], weak: Set<string>) {
  const subject = typed.filter((w) => !LOOSE.has(w));
  const words = subject.length ? subject : typed;
  const all = words.reduce((n, w) => n + weigh(w), 0);
  return (title: string, text: string) => {
    const [t, x] = [title.toLowerCase(), text.toLowerCase()];
    let got = 0;
    for (const w of words) if (wordScore(w, t, x) > 0) got += weigh(w);
    // The AI's words for the same thing can stand in for the ones typed, but not fully.
    let extra = 0;
    for (const w of weak) if (found(t, w)) extra = Math.max(extra, 0.6);
    return Math.max(got / all, extra);
  };
}

type Scored = Answer & { score: number };
const helpAnswer = (h: QuickHelp, score: number): Scored => ({
  key: `help-${h.id}`,
  from: 'Emergency steps',
  title: h.title,
  steps: h.steps,
  href: `/help/${h.id}`,
  linkLabel: 'Open the full card',
  score,
});

/** The words of the question no card or disaster guide speaks of. */
const unknownIn = (typed: string[]) => typed.filter((w) => !LOOSE.has(w) && !known(w));

/** The thing asked about that we have nothing on, as the person wrote it ("insulin"). */
export function missingWord(question: string): string | undefined {
  const w = unknownIn(wordsOf(question)).sort((a, b) => b.length - a.length)[0];
  if (!w || w.length < 4) return undefined;
  return question.toLowerCase().match(new RegExp(`\\b${w}[a-z]*`))?.[0];
}

function cardsFor(question: string, typed: string[], weak: Set<string>) {
  // Someone hurt or sick: the symptom reader was written and checked for exactly this.
  const sym = symptomsOf(question);
  if (sym?.cards.length) {
    const fits = sym.cards
      .map((id) => QUICK_HELP.find((h) => h.id === id))
      .filter((h): h is QuickHelp => !!h)
      .map((h, i) => helpAnswer(h, 40 - i * 6));
    return { fits, near: [] as Answer[] };
  }
  const cover = coverOf(typed, weak);
  const unknown = unknownIn(typed);
  const all: { answer: Scored; share: number }[] = [];
  const add = (title: string, text: string, steps: string, make: (score: number) => Scored) => {
    let share = Math.max(cover(title, text), cover(title, `${text} ${steps}`) * 0.8);
    if (share === 0) return;
    // The subject itself is missing ("insulin", "pool"): close at best, never the answer.
    if (unknown.length) share = Math.min(share, ENOUGH - 0.01);
    const named = cover(title, '');
    all.push({ answer: make(share * 14 + named * 12), share });
  };
  for (const h of QUICK_HELP)
    add(h.title, helpText(h), h.steps.join(' '), (score) => helpAnswer(h, score));
  for (const h of HAZARDS)
    add(h.title, h.search, h.during.join(' '), (score) => ({
      key: `hazard-${h.id}`,
      from: 'Disaster guide',
      title: `${h.title}: if it’s happening now`,
      steps: h.during,
      href: `/hazard/${h.id}`,
      linkLabel: 'See before, during and after',
      score: score + 2,
    }));
  all.sort((a, b) => b.answer.score - a.answer.score);
  // A health question no card covers gets guides only: a near miss could do harm.
  const near = sym
    ? []
    : all
        .filter((c) => c.share >= 0.4)
        .slice(0, 2)
        .map((c) => ({ ...c.answer, near: true }));
  return { fits: all.filter((c) => c.share >= ENOUGH).map((c) => c.answer), near };
}

/**
 * `hints` are extra search words, such as the everyday terms the on-phone AI picked out of a
 * worried, rambling question ("my buddy's leg won't stop gushing" -> bleeding, tourniquet).
 */
export async function ask(question: string, hints: string[] = []): Promise<Answer[]> {
  const typed = wordsOf(question);
  const weak = new Set(wordsOf(hints.join(' ')).filter((w) => !typed.includes(w)));
  const words = [...typed, ...weak];
  if (words.length === 0) return [];
  const answers: (Answer & { score: number })[] = [];
  const need = 2; // at least one of the question's words, said outright

  // 1 and 2. Emergency cards and disaster guides: the most carefully written steps we have,
  // and the most harmful to get wrong. A card has to be about what was asked, not share a
  // word with it ("her face is swelling" must never open Drowning).
  const { fits, near } = cardsFor(question, typed, weak);
  answers.push(...fits);
  const share = coverOf(typed, weak);
  // A list or an article has to name the very thing asked about when no card does.
  const unknown = weak.size ? [] : unknownIn(typed);
  const cover = (title: string, text: string) =>
    unknown.every((w) => wordScore(w, title.toLowerCase(), text.toLowerCase()) > 0)
      ? share(title, text)
      : 0;

  // 3. The "why" notes on the get-ready lists: short and practical.
  for (const list of getChecklists())
    for (const g of list.groups)
      for (const item of g.items) {
        if (!item.why) continue;
        const score = hits(words, `${item.text} ${item.why}`, weak);
        if (score < 4 || cover(item.text, item.why) < ENOUGH) continue;
        answers.push({
          key: `list-${list.id}-${item.id}`,
          from: `Get ready for ${list.title}`,
          title: item.text,
          text: item.why,
          href: `/checklist/${list.id}`,
          linkLabel: 'Open the checklist',
          score: score * 0.9,
        });
      }

  // 4. The saved guides: open the best few and pull out the matching passages.
  const saved = (q: string) =>
    search(q, 40)
      .guides.map((g) => g.item)
      .filter((item) => item.type === 'article' && isDownloaded(item));
  let guides = saved(question);
  // The AI's everyday words find guides a worried, rambling question would miss.
  if (hints.length) {
    const ids = new Set(guides.map((g) => g.id));
    for (const item of saved(hints.join(' ')).slice(0, 6))
      if (!ids.has(item.id)) {
        ids.add(item.id);
        guides.push(item);
      }
  }
  // A whole sentence can match only guides in packs this phone doesn't have.
  // Then look word by word, so "how do I build a shelter" still finds the shelter guide.
  if (guides.length < 3 && words.length > 1) {
    const ids = new Set(guides.map((g) => g.id));
    for (const w of words)
      for (const item of saved(w).slice(0, 6))
        if (!ids.has(item.id)) {
          ids.add(item.id);
          guides.push(item);
        }
  }
  guides = guides.slice(0, 8);
  const read = await Promise.all(
    guides.map(async (item, rank) => {
      try {
        const html = await fileFor(item).text();
        const ranked = passagesOf(html, words, weak).sort((a, b) => b.score - a.score);
        const best = ranked[0];
        return best ? { item, best, next: ranked[1], rank } : null;
      } catch {
        return null;
      }
    }),
  );
  for (const r of read) {
    if (!r || r.best.score < need) continue;
    // One shared word in a long article is not an answer.
    if (cover(r.item.title, `${r.best.heading} ${r.best.text}`) < ENOUGH) continue;
    answers.push({
      key: `guide-${r.item.id}`,
      from: r.best.heading || 'Saved guide',
      title: r.item.title,
      text: shorten(r.best.text),
      context: shorten(
        r.next && r.next.score >= need ? `${r.best.text} ${r.next.text}` : r.best.text,
        900,
      ),
      href: `/item/${r.item.id}`,
      linkLabel: 'Read the full guide',
      score: r.best.score + (8 - r.rank) * 0.3,
    });
  }

  // Nothing really answers it: offer what comes closest, and say that is what it is.
  if (answers.length === 0) return near;

  // Best first, one answer per source, and never a wall of cards.
  const seen = new Set<string>();
  const top = Math.max(0, ...answers.map((a) => a.score));
  return answers
    .sort((a, b) => b.score - a.score)
    .filter((a) => {
      // Weak matches next to a strong one are just noise.
      if (a.score < top * 0.6) return false;
      // A guide and its plain-language twin say the same thing: keep whichever ranked higher.
      const base = a.title.replace(' (in simple words)', '');
      if (seen.has(base)) return false;
      seen.add(base);
      return true;
    })
    .slice(0, 4);
}

export const ASK_IDEAS = [
  'How do I make water safe to drink?',
  'What do I do for a deep cut?',
  'How do I stay warm with no power?',
  'How long is fridge food safe?',
  'How do I start a fire?',
  'What should be in a first aid kit?',
];
