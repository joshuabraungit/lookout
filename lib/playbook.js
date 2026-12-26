// Turns plain words ("stop showing me banks") into rules and changes.
import { ask } from './claude.js';
import { profileText, rulesText } from './context.js';
import { profileSchema } from './profile.js';
import { starterPlaybooks } from './config.js';
import { activeRules, activeSignals, db, getSetting, q, setSetting } from './db.js';

const text = { type: 'string' };
const ints = { type: 'array', items: { type: 'integer' } };
const KINDS = ['fit', 'signal', 'people', 'proof', 'voice', 'other'];

const schema = {
  type: 'object',
  required: ['reply', 'add_rules', 'remove_rules', 'approve_rules', 'reject_rules', 'account_feedback', 'signal_changes', 'add_signals', 'profile_changes'],
  properties: {
    reply: { type: 'string', description: 'A short, warm answer that says exactly what you saved or changed, or answers their question' },
    add_rules: { type: 'array', items: { type: 'object', required: ['kind', 'text'], properties: { kind: { type: 'string', enum: KINDS }, text: { type: 'string', description: 'The rule as one clear sentence' } } } },
    remove_rules: ints,
    approve_rules: { ...ints, description: 'Suggested rules they said yes to' },
    reject_rules: { ...ints, description: 'Suggested rules they said no to' },
    account_feedback: { type: 'array', items: { type: 'object', required: ['account_id', 'verdict', 'reason'], properties: { account_id: { type: 'integer' }, verdict: { type: 'string', enum: ['not_fit', 'more_like'] }, reason: text } } },
    signal_changes: { type: 'array', items: { type: 'object', required: ['signal_id', 'weight', 'active'], properties: { signal_id: { type: 'integer' }, weight: { type: 'integer' }, active: { type: 'boolean' } } } },
    add_signals: { type: 'array', items: { type: 'object', required: ['family', 'name', 'look_for', 'where_to_look', 'weight'], properties: { family: { type: 'string', enum: ['people', 'hiring', 'money', 'systems', 'business'] }, name: text, look_for: text, where_to_look: text, weight: { type: 'integer' } } } },
    profile_changes: { type: 'array', items: { type: 'object', required: ['field', 'value'], properties: { field: { type: 'string', enum: Object.keys(profileSchema.properties) }, value: { type: 'string', description: 'The full new value. For lists, one item per line' } } } },
  },
};

export async function understand(message, { source = 'setup page', repId = null } = {}) {
  const [profile, rules, signals, suggested] = [await getSetting('profile'), await activeRules(), await activeSignals(), await q(db().from('rules').select('*').eq('status', 'suggested'))];
  let recentQuery = db().from('picks').select('id, account_id, created_at, account:accounts(id,name,domain), note:notes!inner(rep_id)').eq('status', 'ready').order('id', { ascending: false }).limit(30);
  if (repId) recentQuery = recentQuery.eq('note.rep_id', repId);
  const recent = await q(recentQuery);

  const { result: r } = await ask({
    task: `Someone on the sales team wrote you a note, the way they'd write to a new teammate. Work out what they want remembered or changed.

- A lasting preference becomes a rule. "Stop showing me banks" becomes "Skip banks." Keep it to what they said. Don't widen it.
- "Not a fit" or "skip" about one account is account_feedback. Only add a rule too if they gave a reason that clearly covers more than that one account.
- "More like this" is account_feedback with more_like.
- Corrections to who we are, who we sell to or who to reach go in profile_changes.
- If a new rule replaces an old one, remove the old one.
- If they only asked a question, like what the rules are, answer it in reply and change nothing.
- If they ask for something in "Rules nothing can change," say kindly that it can't do that, and change nothing.
- If you can't tell what they mean, ask one short question in reply and change nothing.
- In reply, no em dashes, and never use the word "nudge."`,
    prompt: `${profileText(profile)}\n\n${rulesText(rules)}\n\n# Suggested rules waiting for a yes\n${suggested.map((s) => `Rule ${s.id}: ${s.text}`).join('\n') || 'none'}\n\n# Signals\n${signals.map((s) => `Signal ${s.id} (${s.family}, weight ${s.weight}): ${s.name}`).join('\n')}\n\n# Accounts they were shown lately\n${recent.map((p) => `Account ${p.account.id}: ${p.account.name} (${p.account.domain})`).join('\n') || 'none'}\n\n# Their note\n${message.slice(0, 4000)}`,
    schema, maxTokens: 6000,
  });

  const suggestedIds = new Set(suggested.map((s) => Number(s.id)));
  const activeIds = new Set(rules.map((s) => Number(s.id)));
  const signalIds = new Set(signals.map((s) => Number(s.id)));
  const shown = new Set(recent.map((p) => Number(p.account_id)));
  const setStatus = async (ids, allowed, status) => {
    const ok = ids.map(Number).filter((i) => allowed.has(i));
    if (ok.length) await q(db().from('rules').update({ status }).in('id', ok));
  };
  await setStatus(r.approve_rules, suggestedIds, 'active');
  await setStatus(r.reject_rules, suggestedIds, 'removed');
  await setStatus(r.remove_rules, activeIds, 'removed');
  const have = new Set(rules.map((x) => x.text.toLowerCase()));
  const fresh = r.add_rules.filter((x) => !have.has(x.text.toLowerCase()));
  if (fresh.length) await q(db().from('rules').insert(fresh.slice(0, 20).map((x) => ({ kind: x.kind, text: x.text.slice(0, 500), source }))));
  for (const f of r.account_feedback) {
    if (!shown.has(Number(f.account_id))) continue;
    const last = recent.find((p) => Number(p.account_id) === Number(f.account_id));
    await q(db().from('picks').update({ feedback: f.verdict, feedback_reason: f.reason.slice(0, 500) }).eq('id', last.id));
    if (f.verdict === 'not_fit') await q(db().from('accounts').update({ status: 'skipped', skip_reason: f.reason.slice(0, 500) }).eq('id', f.account_id));
    else await setSetting('more_like', [...new Set([...(await getSetting('more_like', [])), last.account.name])].slice(-20));
  }
  for (const s of r.signal_changes) {
    if (signalIds.has(Number(s.signal_id))) await q(db().from('signals').update({ weight: Math.min(5, Math.max(1, s.weight)), active: s.active }).eq('id', s.signal_id));
  }
  if (r.add_signals.length) await q(db().from('signals').insert(r.add_signals.slice(0, 10).map((s) => ({ family: s.family, name: s.name, look_for: s.look_for, where_to_look: s.where_to_look, weight: Math.min(5, Math.max(1, s.weight)) }))));
  if (r.profile_changes.length && profile) {
    const next = { ...profile };
    for (const c of r.profile_changes) {
      next[c.field] = profileSchema.properties[c.field].type === 'array' ? c.value.split('\n').map((x) => x.replace(/^[-*]\s*/, '').trim()).filter(Boolean) : c.value;
    }
    await setSetting('profile', next);
  }
  return r.reply;
}

// Looks for a pattern in what the team keeps skipping. It only ever suggests. A person has to say yes.
export async function notice() {
  const since = new Date(Date.now() - 60 * 86_400_000).toISOString();
  const skips = await q(db().from('picks').select('feedback_reason, account:accounts(name,industry,headcount)').eq('feedback', 'not_fit').gte('created_at', since));
  const waiting = await q(db().from('rules').select('text').in('status', ['suggested', 'removed']));
  if (skips.length < 3) return;
  const rules = await activeRules();
  const { result } = await ask({
    task: `A sales team keeps marking some accounts "not a fit." See whether at least 3 of them share one clear thing in common that isn't already a rule. If so, suggest one rule in one sentence. If the pattern isn't obvious, return an empty string. A guess is worse than nothing here.`,
    prompt: `${rulesText(rules)}\n\n# Already suggested or turned down, don't suggest again\n${waiting.map((w) => w.text).join('\n') || 'none'}\n\n# Skipped\n${skips.map((s) => JSON.stringify({ ...s.account, reason: s.feedback_reason })).join('\n')}`,
    schema: { type: 'object', required: ['rule'], properties: { rule: text } }, maxTokens: 3000,
  });
  if (result.rule.trim()) await q(db().from('rules').insert({ kind: 'fit', text: result.rule.trim().slice(0, 500), status: 'suggested', source: 'noticed' }));
}

// Starter playbooks: every "- " line under a heading becomes a rule the team can keep or drop.
export function parsePlaybook(md) {
  const kindOf = { 'who we sell to': 'fit', 'signals that matter': 'signal', 'people to reach': 'people', 'proof we can use': 'proof', 'how our emails sound': 'voice' };
  let kind = null;
  const rules = [];
  for (const line of md.split('\n')) {
    const h = line.match(/^##\s+(.+)/);
    if (h) { kind = kindOf[h[1].trim().toLowerCase()] || null; continue; }
    const item = line.match(/^-\s+(.+)/);
    if (item && kind) rules.push({ kind, text: item[1].trim() });
  }
  return rules;
}
export async function useStarter(id) {
  const starter = starterPlaybooks().find((p) => p.id === id);
  if (!starter) throw new Error('That starter playbook is not in the folder.');
  const have = new Set((await activeRules()).map((r) => r.text));
  const rows = parsePlaybook(starter.text).filter((r) => !have.has(r.text)).map((r) => ({ ...r, source: `starter: ${id}` }));
  if (rows.length) await q(db().from('rules').insert(rows));
  return rows.length;
}
