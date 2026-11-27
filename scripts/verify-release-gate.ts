import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = process.cwd();

const REQUIRED_DOCS = [
  'README.md',
  'START_HERE.md',
  'PROJECT_STATUS.md',
  'IMPLEMENTATION_PLAN.md',
  'FEATURE_COVERAGE.md',
  'RELEASE_CHECKLIST.md',
  'CHANGELOG.md',
  'TEST_REPORT.md',
  'DEPLOYMENT_REPORT.md',
];

const missingDocs = REQUIRED_DOCS.filter((doc) => !existsSync(resolve(ROOT, doc)));
if (missingDocs.length > 0) {
  console.error(`GATE ERROR: Missing required root docs: ${missingDocs.join(', ')}`);
  process.exit(1);
}

const fcText = readFileSync(resolve(ROOT, 'FEATURE_COVERAGE.md'), 'utf-8');
const fcRows = fcText
  .split('\n')
  .filter((line) => /^\|\s*(0[1-9]|[1-9][0-9]|1[0-2][0-9]|13[0-5])\s*\|/.test(line));

if (fcRows.length !== 135) {
  console.error(`GATE ERROR: Expected 135 GDD sections in FEATURE_COVERAGE.md, found ${fcRows.length}`);
  process.exit(1);
}

const rcText = readFileSync(resolve(ROOT, 'RELEASE_CHECKLIST.md'), 'utf-8');
const rowRegex = /^\|\s*(GATE|DATA|DEPLOY|\d{2,3})\s*\|\s*([A-Z0-9-]+)\s*\|.*\|\s*(NOT_STARTED|IN_PROGRESS|IMPLEMENTED|TESTED|BLOCKED|FAILED|N\/A)\s*\|\s*([^|]*)\|$/;

const counts: Record<string, number> = {
  TESTED: 0,
  IMPLEMENTED: 0,
  IN_PROGRESS: 0,
  NOT_STARTED: 0,
  BLOCKED: 0,
  FAILED: 0,
  'N/A': 0,
};

let totalPreRelease = 0;
let totalDeploy = 0;

for (const line of rcText.split('\n')) {
  const m = rowRegex.exec(line.trim());
  if (!m) continue;
  const secId = m[1];
  const status = m[3];
  if (status) {
    counts[status] = (counts[status] ?? 0) + 1;
  }
  if (secId === 'DEPLOY') {
    totalDeploy += 1;
  } else {
    totalPreRelease += 1;
  }
}

console.log('=== Release Gate Audit ===');
console.log(`FEATURE_COVERAGE.md sections: ${fcRows.length}/135`);
console.log(`RELEASE_CHECKLIST.md pre-release rows: ${totalPreRelease} (expected >= 964)`);
console.log(`RELEASE_CHECKLIST.md post-deploy rows: ${totalDeploy} (expected 7)`);
console.log('Status breakdown:', counts);

if (totalPreRelease < 964) {
  console.error('GATE DECISION: NO-GO (Incomplete RELEASE_CHECKLIST.md row count)');
  process.exit(1);
}

const nonTestedPreRelease =
  (counts.IMPLEMENTED ?? 0) +
  (counts.IN_PROGRESS ?? 0) +
  (counts.NOT_STARTED ?? 0) +
  (counts.BLOCKED ?? 0) +
  (counts.FAILED ?? 0);

if (nonTestedPreRelease > 0 || (counts.TESTED ?? 0) < totalPreRelease) {
  console.error(
    `GATE DECISION: NO-GO (${counts.TESTED ?? 0}/${totalPreRelease} mandatory pre-release rows TESTED)`,
  );
  process.exit(1);
}

console.log('GATE DECISION: GO (100% mandatory pre-release rows TESTED)');
process.exit(0);
