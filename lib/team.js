// What people can ask Lookout for, shared by the API and the Claude connector.
import { db, getSetting, q } from './db.js';
import { loadNote, noteLink } from './email.js';
import { publicPick } from './deliver.js';

export async function latestPicks(repEmail = null) {
  const since = new Date(Date.now() - 8 * 86_400_000).toISOString();
  const reps = await q(db().from('reps').select('id,name,email').eq('active', true).order('id'));
  const style = await getSetting('email_style', 'shapes');
  const wanted = repEmail ? reps.filter((r) => r.email === repEmail.toLowerCase()) : reps;
  const out = [];
  for (const rep of wanted) {
    const notes = await q(db().from('notes').select('id').eq('rep_id', rep.id).eq('status', 'sent').gte('created_at', since).order('id', { ascending: false }));
    const picks = [];
    for (const n of notes) {
      const loaded = await loadNote(n.id);
      picks.push(...loaded.picks.filter((p) => p.feedback !== 'not_fit').map((p) => ({ ...publicPick(p, style), note: noteLink(n.id) })));
    }
    out.push({ rep: rep.name, picks: picks.sort((a, b) => b.score - a.score) });
  }
  return out;
}
