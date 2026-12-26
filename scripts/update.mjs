// Brings in the newest Lookout and leaves alone anything you've changed.
// Run by .github/workflows/update.yml. How it tells: if your copy of a file matches any version Lookout ever shipped,
// you haven't touched it, so it's safe to replace. If it doesn't match, it's yours, and it stays.
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';

const UPSTREAM = process.env.LOOKOUT_UPSTREAM || 'https://github.com/joshuabraungit/lookout.git';
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 });
const tree = (ref) => new Map(git('ls-tree', '-r', '-z', ref).split('\0').filter(Boolean).map((l) => { const [meta, path] = l.split('\t'); return [path, meta.split(' ')[2]]; }));

git('fetch', '--quiet', '--no-tags', UPSTREAM, '+main:refs/lookout/main');
const shipped = new Map();
const raw = git('log', 'refs/lookout/main', '--format=', '--raw', '--no-abbrev', '--no-renames', '--root', '-z').split('\0');
for (let i = 0; i < raw.length - 1; i += 2) {
  const [, , before, after] = raw[i].trim().split(' ');
  const path = raw[i + 1];
  if (!shipped.has(path)) shipped.set(path, new Set());
  shipped.get(path).add(before).add(after);
}

const theirs = tree('refs/lookout/main'), mine = tree('HEAD');
const updated = [], kept = [], removed = [];
for (const [path, blob] of theirs) {
  if (path.startsWith('.github/')) continue; // GitHub doesn't let an update change these
  const have = mine.get(path);
  if (have === blob) continue;
  if (!have || shipped.get(path)?.has(have)) updated.push(path); else kept.push(path);
}
for (const [path, blob] of mine) {
  if (!theirs.has(path) && !path.startsWith('.github/') && shipped.get(path)?.has(blob)) removed.push(path);
}
for (let i = 0; i < updated.length; i += 100) git('checkout', 'refs/lookout/main', '--', ...updated.slice(i, i + 100));
for (let i = 0; i < removed.length; i += 100) git('rm', '-q', '--', ...removed.slice(i, i + 100));

const list = (title, items) => (items.length ? `\n**${title}**\n\n${items.map((p) => `- ${p}`).join('\n')}\n` : '');
const code = kept.filter((p) => /^(api|lib|public|scripts|supabase)\/|^(package|vercel)/.test(p));
const report = `${updated.length + removed.length ? 'Lookout is up to date now.' : 'You already have the newest version.'}\n${list('Updated', updated)}${list('Removed', removed)}${list('Kept your version, because you changed it', kept)}${code.length ? '\nSome of what you changed is code. If something acts up, compare it with the newest version.\n' : ''}`;
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
