import { config } from './config.js';
import { db, q } from './db.js';

export function cleanDomain(input) {
  let s = String(input || '').trim().toLowerCase();
  if (!s) return '';
  s = s.replace(/^[a-z]+:\/\//, '').replace(/^www\./, '').split(/[/?#:\s]/)[0].replace(/\.+$/, '');
  return /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(s) ? s : '';
}

// Reads a CSV, including quoted cells with commas and line breaks in them.
export function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  const s = String(text).replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some(Boolean));
}

const COLUMNS = {
  name: ['company', 'company name', 'account', 'account name', 'name', 'organization'],
  domain: ['domain', 'website', 'company domain', 'company website', 'url', 'company domain name', 'web site'],
  owner: ['owner', 'owner email', 'account owner', 'rep', 'rep email', 'company owner'],
  industry: ['industry'],
  notes: ['notes', 'note', 'description'],
};

export function readAccountRows(text) {
  const rows = parseCsv(text);
  if (rows.length < 2) return { accounts: [], skipped: 0, problem: 'That file needs a header row and at least one company.' };
  const head = rows[0].map((h) => h.toLowerCase());
  const col = Object.fromEntries(Object.entries(COLUMNS).map(([k, names]) => [k, names.map((n) => head.indexOf(n)).find((i) => i >= 0) ?? -1]));
  if (col.name < 0 || col.domain < 0) return { accounts: [], skipped: 0, problem: 'I need two columns: "company" and "domain".' };
  const byDomain = new Map();
  let skipped = 0;
  for (const r of rows.slice(1)) {
    const domain = cleanDomain(r[col.domain]);
    const name = (r[col.name] || '').slice(0, 200);
    if (!domain || !name) { skipped++; continue; }
    const get = (k) => (col[k] >= 0 ? (r[col[k]] || '').slice(0, 1000) : '');
    byDomain.set(domain, { name, domain, owner: get('owner').toLowerCase(), industry: get('industry'), notes: get('notes') });
  }
  return { accounts: [...byDomain.values()], skipped };
}

// Saves uploaded accounts. Anyone listed as owner gets theirs; the rest go to `defaultRepId` (or nobody).
export async function saveAccounts(list, defaultRepId = null) {
  const reps = await q(db().from('reps').select('id,email,name,active'));
  const have = await q(db().from('accounts').select('id,domain,rep_id,origin').eq('origin', 'uploaded'));
  const counts = new Map();
  for (const a of have) counts.set(a.rep_id, (counts.get(a.rep_id) || 0) + 1);
  const existing = new Set(have.map((a) => a.domain));
  const rows = [];
  let overCap = 0;
  for (const a of list) {
    const domain = cleanDomain(a.domain);
    if (!domain || !a.name) continue;
    const owner = a.owner && reps.find((r) => r.email === a.owner || r.name.toLowerCase() === a.owner);
    const rep = owner ? owner.id : defaultRepId;
    if (!existing.has(domain)) {
      if ((counts.get(rep) || 0) >= config.accountCap) { overCap++; continue; }
      counts.set(rep, (counts.get(rep) || 0) + 1);
    }
    rows.push({ name: a.name, domain, origin: 'uploaded', rep_id: rep, industry: a.industry || '', notes: a.notes || '', status: 'active' });
  }
  for (let i = 0; i < rows.length; i += 200) {
    await q(db().from('accounts').upsert(rows.slice(i, i + 200), { onConflict: 'domain' }));
  }
  return { saved: rows.length, overCap };
}
