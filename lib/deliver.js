// Sends a finished note to the other places a team works. All optional. These go to the team, never to a prospect.
import { createHmac } from 'node:crypto';
import { connections, derivedKey } from './config.js';
import { esc, loadNote, noteLink } from './email.js';
import { nameFor } from './lint.js';
import { getSetting } from './db.js';

async function call(url, options, who) {
  const res = await fetch(url, { ...options, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`${who} answered ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const body = await res.text();
  try { return JSON.parse(body); } catch { return body; }
}
const json = (token) => ({ 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) });
const slackSafe = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function publicPick(p, style) {
  return {
    account: p.account.name, domain: p.account.domain, origin: p.account.origin, score: Number(p.score), why_now: p.why_now,
    signals: p.findings.map((f) => ({ what_happened: f.what_happened, date: f.event_date, source: f.source_url })),
    who: p.people.length ? p.people : [p.who], emails: p.emails.map((e, i) => ({ name: nameFor(e, i, style), ...e })),
  };
}

async function slack({ note, picks }) {
  const lines = picks.map((p) => `*${slackSafe(p.account.name)}*\n${slackSafe(p.why_now)}`);
  const text = picks.length ? `${note.kind === 'alert' ? 'Something just changed' : 'This week's signs'}\n\n${lines.join('\n\n')}\n\n<${noteLink(note.id)}|Open the emails>` : 'No signs this week. Nothing fresh cleared the bar.';
  await call(process.env.SLACK_WEBHOOK_URL, { method: 'POST', headers: json(), body: JSON.stringify({ text }) }, 'Slack');
}

async function webhook({ note, picks }, style) {
  const body = JSON.stringify({ event: note.kind === 'alert' ? 'alert' : 'weekly_note', note_id: note.id, picks: picks.map((p) => publicPick(p, style)) });
  const signature = createHmac('sha256', derivedKey('webhook')).update(body).digest('hex');
  await call(process.env.WEBHOOK_URL, { method: 'POST', headers: { ...json(), 'x-lookout-signature': signature }, body }, 'Your webhook');
}

const plain = (p, style) => [`Why now: ${p.why_now}`, ...p.findings.map((f) => `${f.event_date}: ${f.what_happened} ${f.source_url}`), ...p.emails.map((e, i) => `Email ${i + 1} (${nameFor(e, i, style)}${e.to ? `, to ${e.to}` : ''})\nSubject: ${e.subject}\n${e.body}`)].join('\n\n');
const mayCreate = () => process.env.CRM_CREATE_COMPANIES === 'true';

async function hubspot(p, style) {
  const base = process.env.HUBSPOT_BASE_URL || 'https://api.hubapi.com';
  const headers = json(process.env.HUBSPOT_TOKEN);
  const found = await call(`${base}/crm/v3/objects/companies/search`, { method: 'POST', headers, body: JSON.stringify({ filterGroups: [{ filters: [{ propertyName: 'domain', operator: 'EQ', value: p.account.domain }] }], limit: 1 }) }, 'HubSpot');
  let id = found.results?.[0]?.id;
  if (!id && mayCreate()) id = (await call(`${base}/crm/v3/objects/companies`, { method: 'POST', headers, body: JSON.stringify({ properties: { name: p.account.name, domain: p.account.domain } }) }, 'HubSpot')).id;
  if (!id) return;
  await call(`${base}/crm/v3/objects/notes`, { method: 'POST', headers, body: JSON.stringify({
    properties: { hs_timestamp: new Date().toISOString(), hs_note_body: `<strong>Lookout</strong><br>${esc(plain(p, style)).replace(/\n/g, '<br>')}` },
    associations: [{ to: { id }, types: [{ associationCategory: 'HUBSPOT_DEFINED', associationTypeId: 190 }] }],
  }) }, 'HubSpot');
}

const soql = (s) => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
async function salesforce(picks, style) {
  const login = await call(`${process.env.SALESFORCE_URL.replace(/\/+$/, '')}/services/oauth2/token`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'client_credentials', client_id: process.env.SALESFORCE_CLIENT_ID, client_secret: process.env.SALESFORCE_CLIENT_SECRET }) }, 'Salesforce');
  const api = `${login.instance_url}/services/data/v62.0`;
  const headers = json(login.access_token);
  for (const p of picks) {
    const d = soql(p.account.domain).replace(/_/g, '\\_');
    // The website field is free text, so ask broadly and then match the domain exactly.
    const { records = [] } = await call(`${api}/query?q=${encodeURIComponent(`SELECT Id, Website FROM Account WHERE Website LIKE '%${d}%' LIMIT 20`)}`, { headers }, 'Salesforce');
    let id = records.find((r) => String(r.Website).toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0] === p.account.domain)?.Id;
    if (!id && mayCreate()) id = (await call(`${api}/sobjects/Account`, { method: 'POST', headers, body: JSON.stringify({ Name: p.account.name, Website: p.account.domain }) }, 'Salesforce')).id;
    if (!id) continue;
    await call(`${api}/sobjects/Task`, { method: 'POST', headers, body: JSON.stringify({ Subject: `Lookout: ${p.account.name}`.slice(0, 255), Description: plain(p, style).slice(0, 32000), WhatId: id, Status: 'Not Started', Priority: 'Normal' }) }, 'Salesforce');
  }
}

// `to` is one place, so if HubSpot is down, a retry doesn't post to Slack twice.
export async function deliver(noteId, to, pickId = null) {
  const loaded = await loadNote(noteId);
  if (!loaded) return;
  const style = await getSetting('email_style', 'shapes');
  const on = connections();
  if (to === 'slack' && on.slack) await slack(loaded);
  if (to === 'webhook' && on.webhook) await webhook(loaded, style);
  if (to === 'salesforce' && on.salesforce) await salesforce(loaded.picks.filter((p) => Number(p.id) === Number(pickId)), style);
  if (to === 'hubspot' && on.hubspot) for (const p of loaded.picks.filter((x) => Number(x.id) === Number(pickId))) await hubspot(p, style);
}
