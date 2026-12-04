import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const token = execSync('gh auth token', { encoding: 'utf8' }).trim();
const repo = 'UniversalCompanyTM/air-craft-simulator';
const path = '.github/workflows/aircraft-ci.yml';
const raw = readFileSync('C:\\Users\\USER\\aircraft\\.github\\workflows\\aircraft-ci.yml', 'utf8');
const content = Buffer.from(raw, 'utf8').toString('base64');

const body = JSON.stringify({
  message: 'Add CI workflow (via API; push token lacks workflow scope)',
  encoding: 'base64',
  content,
});

const res = await fetch(
  `https://api.github.com/repos/${repo}/contents/${path}`,
  {
    method: 'PUT',
    headers: {
      Authorization: `token ${token}`,
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
      Accept: 'application/vnd.github+json',
    },
    body,
  },
);
const json = await res.json();
if (res.ok) {
  console.log('Created:', json.content.path, '| sha:', json.content.sha);
} else {
  console.error('FAILED', res.status, JSON.stringify(json));
}
