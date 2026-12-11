#!/usr/bin/env node
/**
 * Collects the consumer test results from every matrix job and writes one
 * pass/fail grid to the job summary. On pull requests it also creates or
 * updates a single results comment.
 *
 * Usage: node e2e/consumer/report.mjs <results-dir>
 *
 * Env: GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_SERVER_URL,
 *      GITHUB_API_URL, GITHUB_STEP_SUMMARY, PR_NUMBER (optional), HEAD_SHA (optional)
 */
import { appendFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const MARKER = '<!-- consumer-test-results -->';

const resultsDir = process.argv[2];
const {
    GITHUB_TOKEN: token,
    GITHUB_REPOSITORY: repo,
    GITHUB_RUN_ID: runId,
    GITHUB_SERVER_URL: server = 'https://github.com',
    GITHUB_API_URL: apiUrl = 'https://api.github.com',
    GITHUB_STEP_SUMMARY: stepSummary,
    PR_NUMBER: prNumber,
    HEAD_SHA: headSha,
} = process.env;

const results = existsSync(resultsDir)
    ? readdirSync(resultsDir)
          .map(name => join(resultsDir, name, 'result.json'))
          .filter(file => existsSync(file))
          .map(file => JSON.parse(readFileSync(file, 'utf8')))
    : [];

results.sort(
    (a, b) =>
        Number(a.storybook) - Number(b.storybook) ||
        Number(a.tailwind) - Number(b.tailwind)
);

const artifacts = await listArtifacts();
const runUrl = `${server}/${repo}/actions/runs/${runId}`;
const body = render();

if (stepSummary) appendFileSync(stepSummary, body + '\n');
console.log(body);

if (prNumber) await upsertComment(body);

function render() {
    const lines = [
        MARKER,
        '### Consumer install test',
        '',
        `The packed addon installed into a fresh React + Vite + Storybook project${headSha ? ` at ${headSha.slice(0, 7)}` : ''}. [Workflow run](${runUrl})`,
        '',
    ];

    if (results.length === 0) {
        lines.push('No results were uploaded. Check the workflow run.');
        return lines.join('\n');
    }

    const storybooks = [...new Set(results.map(r => r.storybook))];
    const tailwinds = [...new Set(results.map(r => r.tailwind))];

    lines.push(
        `| | ${tailwinds.map(tw => `Tailwind v${tw}`).join(' | ')} |`,
        `| --- | ${tailwinds.map(() => '---').join(' | ')} |`
    );
    for (const sb of storybooks) {
        const cells = tailwinds.map(tw => {
            const r = results.find(
                x => x.storybook === sb && x.tailwind === tw
            );
            if (!r) return '–';
            const artifact = artifacts.get(`consumer-sb${sb}-tw${tw}`);
            const status = r.passed ? '✅ pass' : '❌ fail';
            return artifact ? `[${status}](${artifact})` : status;
        });
        lines.push(`| **Storybook ${sb}** | ${cells.join(' | ')} |`);
    }
    lines.push('');

    for (const r of results) {
        lines.push(
            '<details>',
            `<summary>${r.passed ? '✅' : '❌'} Storybook ${r.storybook} + Tailwind v${r.tailwind}</summary>`,
            '',
            `Installed: ${Object.entries(r.installed)
                .map(([name, version]) => `\`${name}@${version ?? 'missing'}\``)
                .join(', ')}`,
            '',
            `Build: ${r.build}`,
            ''
        );
        if (r.error) lines.push(`Error: \`${r.error}\``, '');
        for (const page of r.pages) {
            lines.push(
                `- ${page.passed ? '✅' : '❌'} ${page.title} / ${page.name}`
            );
            for (const error of page.errors.slice(0, 5)) {
                lines.push(`  - \`${error.replace(/`/g, "'").slice(0, 300)}\``);
            }
        }
        lines.push('', '</details>', '');
    }

    lines.push(
        'Screenshots of every docs page and a video of the run are in each combination’s artifact (linked in the grid).'
    );
    return lines.join('\n');
}

async function listArtifacts() {
    const links = new Map();
    if (!token || !repo || !runId) return links;
    try {
        const data = await api(
            `/repos/${repo}/actions/runs/${runId}/artifacts?per_page=100`
        );
        for (const artifact of data.artifacts ?? []) {
            links.set(
                artifact.name,
                `${server}/${repo}/actions/runs/${runId}/artifacts/${artifact.id}`
            );
        }
    } catch (error) {
        console.warn(`Could not list artifacts: ${error.message}`);
    }
    return links;
}

async function upsertComment(text) {
    try {
        const comments = await api(
            `/repos/${repo}/issues/${prNumber}/comments?per_page=100`
        );
        const existing = comments.find(
            comment =>
                comment.user?.type === 'Bot' && comment.body?.includes(MARKER)
        );
        if (existing) {
            await api(`/repos/${repo}/issues/comments/${existing.id}`, {
                method: 'PATCH',
                body: JSON.stringify({ body: text }),
            });
        } else {
            await api(`/repos/${repo}/issues/${prNumber}/comments`, {
                method: 'POST',
                body: JSON.stringify({ body: text }),
            });
        }
    } catch (error) {
        // PRs from forks get a read-only token; the job summary still has it
        console.warn(`Could not post the results comment: ${error.message}`);
    }
}

async function api(path, init = {}) {
    const response = await fetch(`${apiUrl}${path}`, {
        ...init,
        headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${token}`,
            'X-GitHub-Api-Version': '2022-11-28',
        },
    });
    if (!response.ok) {
        throw new Error(`${init.method ?? 'GET'} ${path}: ${response.status}`);
    }
    return response.json();
}
