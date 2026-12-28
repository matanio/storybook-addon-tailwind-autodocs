#!/usr/bin/env node
/**
 * Collects the consumer test results from every matrix job and writes one
 * pass/fail grid to the job summary. On pull requests it also creates or
 * updates a single results comment.
 *
 * Usage: node e2e/consumer/report.mjs <results-dir>
 *
 * Env: GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_SERVER_URL,
 *      GITHUB_API_URL, GITHUB_STEP_SUMMARY, PR_NUMBER (optional), HEAD_SHA (optional),
 *      MATRIX_STORYBOOK, MATRIX_TAILWIND, NON_BLOCKING_STORYBOOK (comma lists)
 */
import { appendFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const MARKER = '<!-- consumer-test-results -->';
const BOT_LOGIN = 'github-actions[bot]';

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
    MATRIX_STORYBOOK: matrixStorybook = '9,10',
    MATRIX_TAILWIND: matrixTailwind = '3,4',
    NON_BLOCKING_STORYBOOK: nonBlocking = '10',
} = process.env;

const storybooks = matrixStorybook.split(',');
const tailwinds = matrixTailwind.split(',');
const nonBlockingStorybooks = nonBlocking.split(',');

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

    lines.push(
        `| | ${tailwinds.map(tw => `Tailwind v${tw}`).join(' | ')} |`,
        `| --- | ${tailwinds.map(() => '---').join(' | ')} |`
    );
    for (const sb of storybooks) {
        const cells = tailwinds.map(tw => {
            const r = results.find(
                x => x.storybook === sb && x.tailwind === tw
            );
            // a job that died before writing its result still shows up
            if (!r) return '❌ no result';
            const artifact = artifacts.get(`consumer-sb${sb}-tw${tw}`);
            const status = r.passed ? '✅ pass' : '❌ fail';
            return artifact ? `[${status}](${artifact})` : status;
        });
        const label = nonBlockingStorybooks.includes(sb)
            ? `**Storybook ${sb}** (not required yet)`
            : `**Storybook ${sb}**`;
        lines.push(`| ${label} | ${cells.join(' | ')} |`);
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
        if (r.error) lines.push(`Error: ${code(r.error)}`, '');
        for (const page of r.pages) {
            lines.push(
                `- ${page.passed ? '✅' : '❌'} ${escapeMarkdown(page.title)} / ${escapeMarkdown(page.name)}`
            );
            for (const error of page.errors.slice(0, 5)) {
                lines.push(`  - ${code(error.slice(0, 300))}`);
            }
        }
        lines.push('', '</details>', '');
    }

    lines.push(
        'Each result in the grid links to its artifact: a screenshot of every docs page (in the Storybook UI and full length), a video of the run (`video.webm`) and the build log.'
    );
    return lines.join('\n');
}

function code(text) {
    return `\`${String(text).replace(/`/g, "'").replace(/\s+/g, ' ')}\``;
}

function escapeMarkdown(text) {
    return String(text).replace(/[<>|*_[\]`]/g, char => `\\${char}`);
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
        let existing = null;
        for (let page = 1; page <= 10 && !existing; page++) {
            const comments = await api(
                `/repos/${repo}/issues/${prNumber}/comments?per_page=100&page=${page}`
            );
            existing = comments.find(
                comment =>
                    comment.user?.login === BOT_LOGIN &&
                    comment.body?.includes(MARKER)
            );
            if (comments.length < 100) break;
        }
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
