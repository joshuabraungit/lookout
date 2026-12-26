// Every person gets a LinkedIn link the rep can click. Lookout never opens it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { linkedinLink } from '../lib/people.js';
import { renderNote } from '../lib/email.js';

test('a real profile is used, with tracking dropped', () => {
  assert.deepEqual(linkedinLink({ name: 'Dana Ruiz', linkedin: 'http://www.linkedin.com/in/dana-ruiz?trk=x' }, 'Harborline'), { url: 'https://www.linkedin.com/in/dana-ruiz', exact: true });
  assert.equal(linkedinLink({ name: 'Dana Ruiz', linkedin: 'linkedin.com/in/dana-ruiz' }, 'Harborline').exact, true);
});

test('anything else becomes a search, never a guess', () => {
  for (const linkedin of ['', undefined, 'https://evil.com/in/dana', 'https://linkedin.com.evil.com/in/dana', 'javascript:alert(1)', 'https://www.linkedin.com/company/harborline']) {
    const l = linkedinLink({ name: 'Dana Ruiz', linkedin }, 'Harbor & Line');
    assert.equal(l.exact, false);
    assert.equal(l.url, 'https://www.linkedin.com/search/results/people/?keywords=Dana%20Ruiz%20Harbor%20%26%20Line');
  }
});

test('the note shows the link with a profile, without one, and with only a role', () => {
  process.env.SETUP_PASSWORD ||= 'a-test-password'; process.env.APP_URL ||= 'https://example.com';
  const pick = (people, who) => ({ id: 1, account: { name: 'Harborline', origin: 'new' }, why_now: 'x', findings: [], people, who, emails: [], rules_used: [], flags: [] });
  const html = (p) => renderNote({ note: { id: 1, kind: 'weekly' }, picks: [p], rules: [], style: 'shapes', full: true });
  const a = html(pick([{ name: 'Dana Ruiz', title: 'CHRO', linkedin: 'https://www.linkedin.com/in/dana' }], {}));
  assert.match(a.html, /<a href="https:\/\/www\.linkedin\.com\/in\/dana"[^>]*>Dana Ruiz<\/a>, CHRO/);
  assert.match(a.text, /linkedin\.com\/in\/dana/);
  assert.match(html(pick([], { name: 'Dana Ruiz', title: 'CHRO', source_url: 'https://harborline.com/team' })).html, /keywords=Dana%20Ruiz%20Harborline"[^>]*>find on LinkedIn/);
  assert.match(html(pick([], { role: 'Head of Benefits' })).html, /keywords=Head%20of%20Benefits%20Harborline"[^>]*>find on LinkedIn/);
});
