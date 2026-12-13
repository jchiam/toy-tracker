import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// The release check is wired through two workflows that no test runs. These
// pin the lines its behaviour depends on, so an edit that breaks the wiring
// fails here rather than on the next weekly run.
const workflow = (name: string) =>
  readFileSync(join(import.meta.dirname, '..', '..', '.github', 'workflows', name), 'utf8');

const update = workflow('update-br-data.yml');
const ci = workflow('ci.yml');

/** The step block that starts at `- name: <name>`, up to the next step. */
function step(yaml: string, name: string): string {
  const start = yaml.indexOf(`- name: ${name}`);
  expect(start, `step "${name}"`).toBeGreaterThan(-1);
  const next = yaml.indexOf('\n      - name: ', start + 1);
  return yaml.slice(start, next === -1 ? undefined : next);
}

describe('update-br-data.yml', () => {
  it('runs the release check without stopping the run, writing the report', () => {
    const check = step(update, 'Check released products are mapped');
    expect(check).toContain('id: releases');
    expect(check).toContain('continue-on-error: true');
    expect(check).toContain('BR_PENDING_REPORT:');
    expect(check).toContain('run: npm run check:br-releases');
  });

  it('runs the check before deciding on the pull request', () => {
    expect(update.indexOf('id: releases')).toBeLessThan(update.indexOf('- name: Create PR'));
  });

  it('opens the pull request as a draft carrying the report when the check fails', () => {
    const pr = step(update, 'Create PR');
    expect(pr).toContain('RELEASES: ${{ steps.releases.outcome }}');
    expect(pr).toMatch(/if \[ "\$RELEASES" != "success" \]; then\s+DRAFT="--draft"/);
  });

  it('fails the job last, with the report in the run summary', () => {
    const report = step(update, 'Report unmapped releases');
    expect(report).toContain("if: steps.releases.outcome != 'success'");
    expect(report).toContain('$GITHUB_STEP_SUMMARY');
    expect(report.trimEnd().endsWith('exit 1')).toBe(true);
    expect(update.lastIndexOf('- name: ')).toBe(update.indexOf('- name: Report unmapped releases'));
  });
});

describe('ci.yml', () => {
  it('runs the release check only on the update workflow branches', () => {
    const check = step(ci, 'Check released Baraba Ride products are mapped');
    const prefix = update.match(/BRANCH="(chore\/update-br-data-)\$/)?.[1];
    expect(prefix).toBe('chore/update-br-data-');
    expect(check).toContain(`if: startsWith(github.head_ref, '${prefix}')`);
    expect(check).toContain('run: npm run check:br-releases');
  });
});
