// Everything the setup page does.
import { readAccountRows, saveAccounts, cleanDomain } from '../lib/accounts.js';
import { appVersion, baseUrl, config, connections, derivedKey, starterPlaybooks } from '../lib/config.js';
import { ensureDatabase } from '../lib/setup-db.js';
import { profileText } from '../lib/context.js';
import { activeRules, db, getSetting, q, setSetting } from '../lib/db.js';
import { noteLink, sendToRep } from '../lib/email.js';
import { json, safely, signedIn } from '../lib/http.js';
import { add, inBackground, planDay, work } from '../lib/jobs.js';
import { understand, useStarter } from '../lib/playbook.js';
import { profileSchema } from '../lib/profile.js';
import { validTimeZone } from '../lib/score.js';

const start = () => inBackground(work());
const count = async (query) => { const { count: n, error } = await query; if (error) throw new Error(`Database: ${error.message}`); return n; };
const say = (error) => Object.assign(new Error(error), { say: true });

async function state() {
  const day = new Date().toISOString().slice(0, 10);
  return {
    version: appVersion(),
    connections: connections(),
    website: await getSetting('website', ''),
    learning: await getSetting('learning'),
    profile: await getSetting('profile'),
    email_style: await getSetting('email_style', 'shapes'),
    signals: await q(db().from('signals').select('*').order('family').order('weight', { ascending: false }).order('id')),
    rules: await activeRules(),
    suggested: await q(db().from('rules').select('*').eq('status', 'suggested').order('id')),
    reps: await q(db().from('reps').select('id,name,email,timezone,sign_off').eq('active', true).order('id')),
    accounts: {
      uploaded: await count(db().from('accounts').select('id', { count: 'exact', head: true }).eq('origin', 'uploaded').eq('status', 'active')),
      found: await count(db().from('accounts').select('id', { count: 'exact', head: true }).neq('origin', 'uploaded').eq('status', 'active')),
      cap: config.accountCap, per_day: config.accountsPerDay,
    },
    notes: (await q(db().from('notes').select('id,kind,status,send_at,rep:reps(name)').order('id', { ascending: false }).limit(8))).map((n) => ({ ...n, link: n.status === 'sent' ? noteLink(n.id) : null })),
    jobs: {
      waiting: await count(db().from('jobs').select('id', { count: 'exact', head: true }).in('status', ['queued', 'running'])),
      failed: await q(db().from('jobs').select('kind,error,created_at').eq('status', 'failed').gte('created_at', new Date(Date.now() - 3 * 86_400_000).toISOString()).order('id', { ascending: false }).limit(5)),
    },
    usage: await q(db().from('usage_days').select('*').lte('day', day).order('day', { ascending: false }).limit(30)),
    max_searches: config.maxSearchesPerDay,
    starters: starterPlaybooks().map(({ id, title }) => ({ id, title })),
    links: { mcp: `${baseUrl()}/mcp/${derivedKey('mcp')}`, api: `${baseUrl()}/api/v1`, api_key: derivedKey('api'), webhook_key: derivedKey('webhook'), inbound: `${baseUrl()}/api/inbound` },
  };
}

const actions = {
  async set_website({ url }) {
    const domain = cleanDomain(url);
    if (!domain) throw say("That doesn't look like a website. Try something like yourcompany.com.");
    const full = `https://${String(url).trim().replace(/^[a-z]+:\/\//i, '')}`;
    await setSetting('learning', { url: full, since: new Date().toISOString() });
    await add('learn', { url: full }, { priority: 0 });
    start();
    return { message: 'Reading your website. This takes a few minutes.' };
  },
  async save_profile({ profile }) {
    const next = {};
    for (const [k, s] of Object.entries(profileSchema.properties)) {
      const v = profile?.[k];
      next[k] = s.type === 'array' ? (Array.isArray(v) ? v : String(v || '').split('\n')).map((x) => String(x).trim()).filter(Boolean).slice(0, 60) : String(v || '').slice(0, 3000);
    }
    await setSetting('profile', next);
    return { message: 'Saved.' };
  },
  async tell({ text }) {
    if (!String(text || '').trim()) throw say('Type something first, like "skip companies under 500 people."');
    return { message: await understand(String(text)) };
  },
  async signal({ id, active, weight }) {
    await q(db().from('signals').update({ active: !!active, weight: Math.min(5, Math.max(1, Math.round(Number(weight)) || 3)) }).eq('id', Number(id)));
    return { message: 'Saved.' };
  },
  async upload({ csv, rep_id }) {
    const { accounts, skipped, problem } = readAccountRows(csv);
    if (problem) throw say(problem);
    if (!accounts.length) throw say('I read the file and found no rows with both a company and a website.');
    const { saved, overCap } = await saveAccounts(accounts, Number(rep_id) || null);
    return { message: [`Watching ${saved} account${saved === 1 ? '' : 's'}.`, skipped && `${skipped} row${skipped === 1 ? '' : 's'} had no company or website, so I left ${skipped === 1 ? 'it' : 'them'} out.`, overCap && `${overCap} went over the limit of ${config.accountCap} per rep, so I left ${overCap === 1 ? 'it' : 'them'} out.`].filter(Boolean).join(' ') };
  },
  async add_rep({ name, email, timezone, sign_off }) {
    const e = String(email || '').trim().toLowerCase();
    if (!name || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[a-z]{2,}$/.test(e)) throw say('I need a name and a work email.');
    if (!validTimeZone(timezone)) throw say("That time zone isn't one I know.");
    await q(db().from('reps').upsert({ name: String(name).slice(0, 100), email: e, timezone, sign_off: String(sign_off || '').slice(0, 60), active: true }, { onConflict: 'email' }));
    return { message: `${name} will get the Monday note.` };
  },
  async remove_rep({ id }) {
    await q(db().from('reps').update({ active: false }).eq('id', Number(id)));
    await q(db().from('accounts').update({ rep_id: null }).eq('rep_id', Number(id)).neq('origin', 'uploaded'));
    return { message: 'Removed. They won’t get any more notes.' };
  },
  async rule({ id, status }) {
    if (!['active', 'removed'].includes(status)) throw say('Rules can be kept or removed.');
    await q(db().from('rules').update({ status }).eq('id', Number(id)));
    return { message: status === 'active' ? 'Saved as a rule.' : 'Rule removed.' };
  },
  async starter({ id }) {
    const n = await useStarter(String(id));
    return { message: n ? `Added ${n} rules. Remove any that aren't you.` : 'You already have all of those.' };
  },
  async style({ style }) {
    await setSetting('email_style', style === 'short' ? 'short' : 'shapes');
    return { message: 'Saved.' };
  },
  async test_email({ id }) {
    await sendToRep(Number(id), { subject: 'Lookout can reach you', text: 'It works. Reply with something like "skip banks" to test replies.', html: '<p>It works. Reply with something like "skip banks" to test replies.</p>' });
    return { message: 'Sent. Check your inbox.' };
  },
  async run_now() {
    if (!(await getSetting('profile'))) throw say('Paste your website first.');
    await planDay(new Date(), { again: `:${Math.floor(Date.now() / 600_000)}` });
    start();
    return { message: 'Checking the pockets now. This can take up to an hour.' };
  },
  async send_now() {
    const reps = await q(db().from('reps').select('id').eq('active', true));
    if (!reps.length) throw say('Add someone to send it to first.');
    if (!(await getSetting('profile'))) throw say('Paste your website first.');
    const now = new Date();
    const extra = `:now:${Math.floor(now / 600_000)}`; // two taps in ten minutes still make one note
    for (const r of reps) await add('weekly', { rep_id: r.id, week: now.toISOString().slice(0, 10), send_at: now, extra }, { dedupe: `weekly:${r.id}${extra}`, priority: 5 });
    start();
    return { message: "Writing it up from what I've found so far. It'll be in your inbox in 10 to 20 minutes." };
  },
};

export const GET = safely(async (request) => {
  if (!signedIn(request)) return json({ error: 'Please sign in.' }, 401);
  if (new URL(request.url).searchParams.get('download') === 'profile') {
    const p = await getSetting('profile');
    const rules = await activeRules();
    return new Response(`${profileText(p)}\n\n# Playbook\n${rules.map((r) => `- ${r.text}`).join('\n')}\n`, { headers: { 'content-type': 'text/markdown; charset=utf-8', 'content-disposition': 'attachment; filename="lookout-profile.md"', 'cache-control': 'no-store' } });
  }
  await ensureDatabase();
  return json(await state());
});

export const POST = safely(async (request) => {
  if (!signedIn(request)) return json({ error: 'Please sign in.' }, 401);
  if (!(request.headers.get('content-type') || '').includes('application/json')) return json({ error: 'Send JSON.' }, 415);
  const { action, ...input } = await request.json();
  if (!Object.hasOwn(actions, action)) return json({ error: 'No such action.' }, 400);
  try {
    return json({ ok: true, ...(await actions[action](input)) });
  } catch (err) {
    if (err.say) return json({ error: err.message }, 400);
    throw err;
  }
});
