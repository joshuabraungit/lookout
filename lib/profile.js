// Reads the seller's website and writes the first guess: who they sell to, and 30 to 45 signals.
import { ask, fetchPages, search } from './claude.js';
import { rulesText, FAMILIES } from './context.js';
import { activeRules, db, q, setSetting } from './db.js';

const text = { type: 'string' };
const texts = { type: 'array', items: text };

export const profileSchema = {
  type: 'object',
  required: ['company', 'sells', 'buyers', 'problem', 'old_way', 'job_to_be_done', 'ideal_customer', 'moments', 'titles_to_reach', 'titles_to_skip', 'past_wins', 'proof'],
  properties: {
    company: text, sells: text, buyers: text, problem: text,
    old_way: { type: 'string', description: 'How buyers get the job done today. Describe it as reasonable.' },
    job_to_be_done: text,
    ideal_customer: { type: 'string', description: 'Size, industry and team shape, modeled on real customers named on the site' },
    moments: { ...texts, description: 'What changed one day that created the need' },
    titles_to_reach: texts, titles_to_skip: texts,
    past_wins: { ...texts, description: 'Customers named on the site' },
    proof: { ...texts, description: 'Named customers, real numbers and quotes that are published on the site, word for word' },
  },
};

const signal = {
  type: 'object',
  required: ['family', 'name', 'look_for', 'where_to_look', 'weight'],
  properties: {
    family: { type: 'string', enum: Object.keys(FAMILIES) },
    name: { type: 'string', description: 'Short, like "First SDR manager role"' },
    look_for: { type: 'string', description: 'What would count, specific enough that two people would agree' },
    where_to_look: text,
    weight: { type: 'integer', description: '1 to 5. 5 means the need is almost certainly showing up right now' },
  },
};

export async function learnSite(url) {
  const rules = await activeRules();
  const { result } = await ask({
    task: `Read a seller's website and work out who they sell to, the problem they solve, and which public events would mean a company might need them now. This is a first guess the seller will correct, so be specific rather than safe.

Write between 30 and 45 signals, spread across all five families:
${Object.entries(FAMILIES).map(([k, v]) => `- ${k}: ${v}`).join('\n')}

A good signal is an event with a date that shows up in public: job posts, company news, press releases, SEC filings, earnings calls, company websites. LinkedIn is off limits. Skip anything only an insider could see.

If a new law, or a tool shutting down or changing its price, is ever why someone needs this seller, write a signal for it. A law isn't about one company, so the signal is the company's own dated response to it: a board agenda, a bid request, a job post or an announcement that mentions it. Leave both out if they don't fit this seller.

The best signals come from the seller's own customers. For each case study, work out what was going on right before that customer bought, put it in moments, and write a signal that would catch another company in the same spot.`,
    prompt: `The seller's website: ${url}

Open the case studies first and read up to four all the way through. Then open the home page and the product pages. If the site can't be opened, search for the company instead.

${rulesText(rules)}`,
    schema: { type: 'object', required: ['profile', 'signals'], properties: { profile: profileSchema, signals: { type: 'array', items: signal, minItems: 30 } } },
    tools: [fetchPages(8), search(5)],
    maxTokens: 24000,
    verify: (r) => {
      const families = new Set(r.signals.map((s) => s.family));
      return Object.keys(FAMILIES).filter((f) => !families.has(f)).map((f) => `there are no signals in the ${f} family`);
    },
  });
  const signals = result.signals.slice(0, 45).map((s) => ({ family: s.family, name: s.name, look_for: s.look_for, where_to_look: s.where_to_look, weight: Math.min(5, Math.max(1, s.weight)), active: true }));
  const old = await q(db().from('signals').select('id'));
  await q(db().from('signals').insert(signals));
  if (old.length) await q(db().from('signals').delete().in('id', old.map((s) => s.id)));
  await setSetting('website', url);
  await setSetting('profile', result.profile);
}
