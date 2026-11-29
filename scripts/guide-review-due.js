// Lists admin guides whose legalScope.nextReviewAt is past or coming up.
// Usage: node scripts/guide-review-due.js [--days 30] [--today YYYY-MM-DD]
const fs = require('fs');
const path = require('path');

const GUIDE_DIR = path.resolve(__dirname, '../src/constants/content/adminGuides/guides');

function argValue(name, fallback) {
  const i = process.argv.indexOf(name);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const days = Number(argValue('--days', '30'));
const today = argValue('--today', new Date().toISOString().slice(0, 10));
const horizon = new Date(Date.parse(today) + days * 86400000).toISOString().slice(0, 10);

const rows = [];
const missing = [];
for (const name of fs.readdirSync(GUIDE_DIR).sort()) {
  if (!name.endsWith('.ts') || name === 'index.ts') continue;
  const text = fs.readFileSync(path.join(GUIDE_DIR, name), 'utf8');
  const next = text.match(/nextReviewAt:\s*'(\d{4}-\d{2}-\d{2})'/);
  const verified = text.match(/sourceVerifiedAt:\s*'(\d{4}-\d{2}-\d{2})'/);
  const id = name.replace(/\.ts$/, '');
  if (!next) {
    missing.push(id);
    continue;
  }
  if (next[1] <= horizon) {
    rows.push({ id, next: next[1], verified: verified ? verified[1] : '?' });
  }
}

rows.sort((a, b) => a.next.localeCompare(b.next) || a.id.localeCompare(b.id));
const overdue = rows.filter((r) => r.next < today);
const upcoming = rows.filter((r) => r.next >= today);

console.log(`Guide review status on ${today} (window: next ${days} days)`);
console.log(`Overdue: ${overdue.length} | Due within window: ${upcoming.length} | Missing legalScope: ${missing.length}`);
for (const [label, list] of [['OVERDUE', overdue], ['DUE', upcoming]]) {
  for (const r of list) console.log(`[${label}] ${r.next}  ${r.id}  (verified ${r.verified})`);
}
for (const id of missing) console.log(`[NO-SCOPE] ${id}`);

process.exitCode = missing.length > 0 ? 1 : 0;
