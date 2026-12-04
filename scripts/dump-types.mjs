import { readFileSync } from 'node:fs';
const text = readFileSync('C:\\Users\\USER\\aircraft\\global-aircraft-registry-complete.txt', 'utf8');
const MONTHS = new Set(['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']);
const COUNTRY = /\b(?:USA|USSR|UK|France|Germany|Italy|Russia|Japan|Canada|Brazil|Romania|Netherlands|Spain|Sweden|Switzerland|Poland|Czechoslovakia|Austria|Belgium|China|Europe|International|Australia|India|Israel|Argentina|Finland|Norway|Denmark|Greece|Turkey|Mexico|Chile|Portugal|Ireland|Hungary|Yugoslavia|South Africa)\b/;
const counts = new Map();
let n = 0;
for (const raw of text.split('\n')) {
  const line = raw.trim().replace(/\s+\/\s+/g, '/').replace(/\s{2,}/g, ' ');
  if (!/^\d{4}\s/.test(line) || /^\d{4}\s+\(\d+\)/.test(line)) continue;
  let rest = line.slice(4).trim();
  const f = rest.split(/\s+/)[0];
  if (MONTHS.has(f)) { rest = rest.slice(f.length).trim(); const s = rest.split(/\s+/)[0]; if (/^\d{1,2}$/.test(s)) rest = rest.slice(s.length).trim(); }
  const m = rest.match(COUNTRY);
  if (!m) continue;
  const before = rest.slice(0, m.index).trim();
  // Take last 2-5 words before origin as candidate type tail.
  const words = before.split(/\s+/);
  for (let k = 1; k <= Math.min(5, words.length); k++) {
    const cand = words.slice(-k).join(' ');
    counts.set(cand, (counts.get(cand) || 0) + 1);
  }
  n++;
}
console.log('data lines:', n);
console.log('most common tails (count>=3):');
[...counts.entries()].filter(([k,v]) => v>=3).sort((a,b)=>b[1]-a[1]).slice(0,120).forEach(([k,v])=>console.log(`${v}\t${k}`));
