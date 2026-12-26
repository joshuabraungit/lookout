// The plain-text briefing Claude reads on every run: who we are, and the rules the team set.
import { activeRules, getSetting } from './db.js';

export const FAMILIES = {
  people: 'People changes',
  hiring: 'Hiring',
  money: 'Money and growth',
  systems: 'Systems and process',
  business: 'Business moves',
};

const list = (x) => (Array.isArray(x) && x.length ? x.join('; ') : 'not known');

export function profileText(p) {
  if (!p) return '';
  return `# Who we are
Company: ${p.company}
What we sell: ${p.sells}
Who buys it: ${p.buyers}
The problem it solves: ${p.problem}
How buyers get this done today: ${p.old_way}
Job to be done: ${p.job_to_be_done}
Good-fit customers: ${p.ideal_customer}
What changes one day and creates the need: ${list(p.moments)}
People to reach: ${list(p.titles_to_reach)}
People to skip: ${list(p.titles_to_skip)}
Past wins: ${list(p.past_wins)}
Proof we can use: ${list(p.proof)}`;
}

export function rulesText(rules) {
  if (!rules.length) return '# Playbook\nNo rules yet.';
  return `# Playbook\nThe team set these rules. Follow every one that applies.\n${rules.map((r) => `Rule ${r.id} (${r.kind}): ${r.text}`).join('\n')}`;
}

export async function briefing() {
  const [profile, rules] = [await getSetting('profile'), await activeRules()];
  if (!profile) throw new Error('No seller profile yet. Paste your website on the setup page first.');
  const today = new Date().toISOString().slice(0, 10);
  return { profile, rules, today, text: `${profileText(profile)}\n\n${rulesText(rules)}\n\nToday is ${today}.` };
}
