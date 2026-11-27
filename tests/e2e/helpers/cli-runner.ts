import { execFile, spawn } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export type ProjectCliScript =
  | 'build'
  | 'typecheck'
  | 'lint'
  | 'test'
  | 'sim:10k'
  | 'verify:gate';

export interface CliRunOptions {
  env?: Record<string, string>;
  timeoutMs?: number;
}

export interface CliRunResult {
  command: string;
  exitCode: number;
  stdout: string;
  stderr: string;
  durationMs: number;
}

export interface RootDocsAuditResult {
  missingDocs: string[];
  emptyDocs: string[];
  featureCoverageSectionCount: number;
  releaseChecklistAtomicRowCount: number;
}

export interface SecurityHygieneAuditResult {
  gitignoreCoversMandatoryExclusions: boolean;
  secretPatternMatches: string[];
  hardcodedLocalhostMatchesInDist: string[];
  trackedAgentsOrPrivateFiles: string[];
}

const HELPERS_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(HELPERS_DIR, '../../..');

export function getProjectRootPath(): string {
  return PROJECT_ROOT;
}

export function runProjectCliScript(
  script: ProjectCliScript,
  extraArgs: string[] = [],
  options?: CliRunOptions
): Promise<CliRunResult> {
  const args = ['run', script];
  if (extraArgs.length > 0) {
    args.push('--', ...extraArgs);
  }
  const command = `npm ${args.join(' ')}`;
  const timeoutMs = options?.timeoutMs ?? 300_000;
  const startedAt = Date.now();

  return new Promise((resolve) => {
    const child = spawn('npm', args, {
      cwd: PROJECT_ROOT,
      env: {
        ...process.env,
        ...(options?.env ?? {}),
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        child.kill('SIGKILL');
        resolve({
          command,
          exitCode: -1,
          stdout,
          stderr: `${stderr}\n[cli-runner] Timed out after ${timeoutMs}ms`,
          durationMs: Date.now() - startedAt,
        });
      }
    }, timeoutMs);

    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString('utf-8');
    });

    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf-8');
    });

    child.on('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve({
          command,
          exitCode: -1,
          stdout,
          stderr: `${stderr}\n${err.message}`,
          durationMs: Date.now() - startedAt,
        });
      }
    });

    child.on('close', (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve({
          command,
          exitCode: code ?? -1,
          stdout,
          stderr,
          durationMs: Date.now() - startedAt,
        });
      }
    });
  });
}

const MANDATORY_ROOT_DOCS = [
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

export async function auditMandatoryRootDocs(): Promise<RootDocsAuditResult> {
  const missingDocs: string[] = [];
  const emptyDocs: string[] = [];
  let featureCoverageSectionCount = 0;
  let releaseChecklistAtomicRowCount = 0;

  for (const docName of MANDATORY_ROOT_DOCS) {
    const docPath = path.join(PROJECT_ROOT, docName);
    try {
      const content = await fs.readFile(docPath, 'utf-8');
      if (content.trim().length === 0) {
        emptyDocs.push(docName);
      }
      if (docName === 'FEATURE_COVERAGE.md') {
        const uniqueSections = new Set<string>();
        for (const line of content.split(/\r?\n/)) {
          const tableMatch = line.match(
            /^\s*\|\s*(?:Sec(?:tion)?\s*)?(0[1-9]|[1-9]\d|1[0-2]\d|13[0-5])\b/i
          );
          const headingMatch = line.match(
            /^\s*#{1,6}\s*(?:Sec(?:tion)?\s*)?(0[1-9]|[1-9]\d|1[0-2]\d|13[0-5])\b/i
          );
          const secId = tableMatch?.[1] ?? headingMatch?.[1];
          if (secId) {
            uniqueSections.add(secId.padStart(2, '0'));
          }
        }
        featureCoverageSectionCount = uniqueSections.size;
      }
      if (docName === 'RELEASE_CHECKLIST.md') {
        const rows = content
          .split(/\r?\n/)
          .filter((line) => /^\s*(?:- \[[ xX]\]|\|\s*\d+|\|\s*Sec)/i.test(line));
        releaseChecklistAtomicRowCount = rows.length;
      }
    } catch {
      missingDocs.push(docName);
    }
  }

  return {
    missingDocs,
    emptyDocs,
    featureCoverageSectionCount,
    releaseChecklistAtomicRowCount,
  };
}

async function walkFiles(dirPath: string): Promise<string[]> {
  const results: string[] = [];
  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name === '.git') continue;
        results.push(...(await walkFiles(fullPath)));
      } else if (entry.isFile()) {
        results.push(fullPath);
      }
    }
  } catch {
    // Directory may not exist yet
  }
  return results;
}

const SECRET_PATTERNS: RegExp[] = [
  /sk-[A-Za-z0-9]{20,}/,
  /ghp_[A-Za-z0-9]{20,}/,
  /github_pat_[A-Za-z0-9_]{20,}/,
  /AIza[0-9A-Za-z_-]{35}/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
];

export async function auditRepoAndBundleSecurityHygiene(): Promise<SecurityHygieneAuditResult> {
  let gitignoreCoversMandatoryExclusions = false;
  try {
    const gitignore = await fs.readFile(path.join(PROJECT_ROOT, '.gitignore'), 'utf-8');
    const required = ['node_modules', 'dist', '.env', '.agents', 'test-results', 'playwright-report'];
    gitignoreCoversMandatoryExclusions = required.every((item) => gitignore.includes(item));
  } catch {
    gitignoreCoversMandatoryExclusions = false;
  }

  const secretPatternMatches: string[] = [];
  const srcFiles = await walkFiles(path.join(PROJECT_ROOT, 'src'));
  const distFiles = await walkFiles(path.join(PROJECT_ROOT, 'dist'));

  for (const filePath of [...srcFiles, ...distFiles]) {
    if (!/\.(ts|tsx|js|jsx|mjs|cjs|json|html|css)$/i.test(filePath)) continue;
    const content = await fs.readFile(filePath, 'utf-8');
    for (const pattern of SECRET_PATTERNS) {
      if (pattern.test(content)) {
        secretPatternMatches.push(`${path.relative(PROJECT_ROOT, filePath)} (${pattern.source})`);
      }
    }
  }

  const hardcodedLocalhostMatchesInDist: string[] = [];
  for (const filePath of distFiles) {
    if (!/\.(js|mjs|html|css)$/i.test(filePath)) continue;
    const content = await fs.readFile(filePath, 'utf-8');
    if (/https?:\/\/localhost(?::\d+)?/i.test(content)) {
      hardcodedLocalhostMatchesInDist.push(path.relative(PROJECT_ROOT, filePath));
    }
  }

  const trackedAgentsOrPrivateFiles: string[] = [];
  try {
    const { stdout } = await execFileAsync('git', ['ls-files'], { cwd: PROJECT_ROOT });
    const trackedFiles = stdout
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    for (const filePath of trackedFiles) {
      if (
        filePath === '.agents' ||
        filePath.startsWith('.agents/') ||
        path.basename(filePath).startsWith('.env.local') ||
        filePath.endsWith('.pem')
      ) {
        trackedAgentsOrPrivateFiles.push(filePath);
      }
    }
  } catch {
    // Not a git repository yet or git unavailable; no tracked files to flag
  }

  return {
    gitignoreCoversMandatoryExclusions,
    secretPatternMatches,
    hardcodedLocalhostMatchesInDist,
    trackedAgentsOrPrivateFiles,
  };
}
