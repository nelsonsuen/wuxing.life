/**
 * Idempotent Brevo v3 Custom Contact Attribute Setup Script (v6.1)
 *
 * Loads BREVO_API_KEY from web/.env.local (or repo-root .env.local) and ensures
 * all 8 structured Five-Element contact attributes exist in Brevo as `normal` / `text`
 * attributes so Brevo never silently drops custom chart properties on upsert.
 *
 * Security: NEVER logs or prints BREVO_API_KEY.
 *
 * Usage:
 *   node scripts/setup-brevo-attributes.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

const REQUIRED_ATTRIBUTES = [
  // Original 8 chart & profile attributes
  { name: 'ARCHETYPE', type: 'text' },
  { name: 'PRIMARY_ELEMENT', type: 'text' },
  { name: 'SECONDARY_ELEMENT', type: 'text' },
  { name: 'MISSING_ELEMENT', type: 'text' },
  { name: 'WALLPAPER_SLUG', type: 'text' },
  { name: 'BIRTH_DATE', type: 'text' },
  { name: 'TIMEZONE', type: 'text' },
  { name: 'ELEMENT_BREAKDOWN', type: 'text' },
  // v6.3.1 segmentation attributes
  { name: 'SOURCE_FORM', type: 'text' },
  { name: 'INTEREST_OBJECTS', type: 'text' },
  // v6.3.2 chart identity + sticky multi-form segmentation attributes
  { name: 'DAY_MASTER', type: 'text' },
  { name: 'FOUR_PILLARS', type: 'text' },
  { name: 'FIRST_SOURCE', type: 'text' },
  { name: 'SOURCE_FORMS', type: 'text' },
  { name: 'OPT_IN_READING', type: 'boolean' },
  { name: 'OPT_IN_SOLAR_LETTER', type: 'boolean' },
  { name: 'OPT_IN_OBJECTS_WAITLIST', type: 'boolean' },
];

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return false;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key] && val) {
      process.env[key] = val;
    }
  }
  return true;
}

const envCandidates = [
  path.join(REPO_ROOT, 'web', '.env.local'),
  path.join(REPO_ROOT, '.env.local'),
];

let loadedFrom = null;
for (const candidate of envCandidates) {
  if (loadEnvFile(candidate)) {
    loadedFrom = candidate;
    if (process.env.BREVO_API_KEY) break;
  }
}

const apiKey = process.env.BREVO_API_KEY?.trim();
if (!apiKey) {
  console.error(
    'Missing BREVO_API_KEY. Please add your Brevo v3 API key to web/.env.local and re-run.'
  );
  process.exit(1);
}

console.log(`Loaded Brevo configuration from ${loadedFrom || 'process.env'}.`);
console.log(`Provisioning ${REQUIRED_ATTRIBUTES.length} custom contact attributes...\n`);

let createdCount = 0;
let existingCount = 0;
let failedCount = 0;

for (const attr of REQUIRED_ATTRIBUTES) {
  const url = `https://api.brevo.com/v3/contacts/attributes/normal/${encodeURIComponent(attr.name)}`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ type: attr.type }),
    });

    if (res.status === 201 || res.status === 204 || res.ok) {
      createdCount++;
      console.log(`  [CREATED]  ${attr.name} (${attr.type})`);
      continue;
    }

    const errText = await res.text().catch(() => '');
    const lower = errText.toLowerCase();
    if (
      res.status === 400 &&
      (lower.includes('already exist') ||
        lower.includes('duplicate') ||
        lower.includes('must be unique'))
    ) {
      existingCount++;
      console.log(`  [EXISTS]   ${attr.name} (${attr.type})`);
      continue;
    }

    failedCount++;
    console.error(`  [FAILED]   ${attr.name} -> HTTP ${res.status}: ${errText.slice(0, 160)}`);
  } catch (err) {
    failedCount++;
    console.error(
      `  [ERROR]    ${attr.name} -> ${err instanceof Error ? err.message : 'Network error'}`
    );
  }
}

console.log(
  `\nSummary: ${createdCount} created, ${existingCount} already existed, ${failedCount} failed.`
);

if (failedCount > 0) {
  process.exit(1);
}
