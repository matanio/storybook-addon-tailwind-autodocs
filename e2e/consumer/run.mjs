#!/usr/bin/env node
/**
 * Installs the packed addon into a throwaway React + Vite + Storybook project,
 * the way a user would, then builds that project's Storybook and visits every
 * page the addon generated in a headless browser.
 *
 * Usage:
 *   node e2e/consumer/run.mjs --tarball <addon.tgz> --storybook 9 --tailwind 4 --out <dir>
 *
 * Writes to --out: result.json, build.log, screenshots/*.png and video.webm.
 * Exits with 1 if the build fails, no pages are generated, or any page
 * logs a console error.
 */
import { spawnSync } from 'node:child_process';
import {
    cpSync,
    createReadStream,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readdirSync,
    readFileSync,
    renameSync,
    rmSync,
    statSync,
    writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

const ADDON_NAME = 'storybook-addon-tailwind-autodocs';
const ADDON_TAG = 'tailwind-autodocs';
const ADDON_LOG_ERROR = `[${ADDON_NAME}] Error`;
const TEMPLATE_DIR = join(dirname(fileURLToPath(import.meta.url)), 'template');
const RENDER_TIMEOUT = 30_000;

const { values: args } = parseArgs({
    options: {
        tarball: { type: 'string' },
        storybook: { type: 'string' },
        tailwind: { type: 'string' },
        out: { type: 'string' },
        keep: { type: 'boolean', default: false },
    },
});

if (!args.tarball || !args.storybook || !args.tailwind || !args.out) {
    console.error(
        'Usage: run.mjs --tarball <addon.tgz> --storybook <major> --tailwind <3|4> --out <dir>'
    );
    process.exit(2);
}

const tarball = resolve(args.tarball);
const outDir = resolve(args.out);
const sbMajor = args.storybook;
const twMajor = args.tailwind;

if (twMajor !== '3' && twMajor !== '4') {
    console.error(`--tailwind must be 3 or 4, got ${twMajor}`);
    process.exit(2);
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });

const result = {
    storybook: sbMajor,
    tailwind: twMajor,
    installed: {},
    build: 'skipped',
    pages: [],
    error: null,
    passed: false,
};

const workDir = mkdtempSync(
    join(tmpdir(), `consumer-sb${sbMajor}-tw${twMajor}-`)
);
const buildLog = [];
console.log(`Consumer project: ${workDir}`);

try {
    setUpProject();
    buildStorybook();
    await visitPages();
    result.passed =
        result.build === 'passed' &&
        result.pages.length > 0 &&
        result.pages.every(page => page.passed);
} catch (error) {
    result.error = error instanceof Error ? error.message : String(error);
    console.error(result.error);
} finally {
    writeFileSync(join(outDir, 'build.log'), buildLog.join('\n'));
    writeFileSync(
        join(outDir, 'result.json'),
        JSON.stringify(result, null, 4) + '\n'
    );
    if (!args.keep) rmSync(workDir, { recursive: true, force: true });
}

printSummary();
process.exit(result.passed ? 0 : 1);

function setUpProject() {
    cpSync(TEMPLATE_DIR, workDir, { recursive: true });

    // the addon picks the loader from the stories list, so v3 points at the
    // config file and v4 at the CSS file, exactly as the README says
    const themeFile =
        twMajor === '3' ? '../tailwind.config.js' : '../src/index.css';
    if (twMajor === '3') rmSync(join(workDir, 'src/index.css'));
    else rmSync(join(workDir, 'tailwind.config.js'));

    mkdirSync(join(workDir, '.storybook'), { recursive: true });
    writeFileSync(
        join(workDir, '.storybook/main.ts'),
        `import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
    stories: ['../src/**/*.stories.@(ts|tsx)', '${themeFile}'],
    addons: ['@storybook/addon-docs', '${ADDON_NAME}'],
    framework: {
        name: '@storybook/react-vite',
        options: {},
    },
};

export default config;
`
    );

    writeFileSync(
        join(workDir, 'package.json'),
        JSON.stringify(
            {
                name: `consumer-sb${sbMajor}-tw${twMajor}`,
                private: true,
                type: 'module',
            },
            null,
            4
        ) + '\n'
    );

    const packages = [
        tarball,
        `storybook@^${sbMajor}`,
        `@storybook/react-vite@^${sbMajor}`,
        `@storybook/addon-docs@^${sbMajor}`,
        `tailwindcss@^${twMajor}`,
        'react@^19',
        'react-dom@^19',
        'vite@^6',
        'typescript@^5',
        'playwright@^1',
    ];
    run('npm', [
        'install',
        '--save-dev',
        '--no-audit',
        '--no-fund',
        ...packages,
    ]);
    run('npx', ['playwright', 'install', 'chromium']);

    const require = createRequire(join(workDir, 'package.json'));
    for (const name of [
        ADDON_NAME,
        'storybook',
        '@storybook/react-vite',
        'tailwindcss',
        'vite',
        'react',
    ]) {
        try {
            result.installed[name] = require(`${name}/package.json`).version;
        } catch {
            result.installed[name] = null;
        }
    }
}

function buildStorybook() {
    const output = run(
        'npx',
        ['storybook', 'build', '--output-dir', 'storybook-static'],
        { allowFailure: true }
    );
    if (output.status !== 0) {
        result.build = 'failed';
        throw new Error(`storybook build exited with ${output.status}`);
    }
    if (output.text.includes(ADDON_LOG_ERROR)) {
        result.build = 'failed';
        throw new Error('storybook build logged an addon error');
    }
    result.build = 'passed';
}

async function visitPages() {
    const staticDir = join(workDir, 'storybook-static');
    const index = JSON.parse(
        readFileSync(join(staticDir, 'index.json'), 'utf8')
    );
    const entries = Object.values(index.entries).filter(entry =>
        entry.tags?.includes(ADDON_TAG)
    );
    if (entries.length === 0) {
        throw new Error(`no ${ADDON_TAG} entries found in index.json`);
    }

    const { server, origin } = await serve(staticDir);
    const require = createRequire(join(workDir, 'package.json'));
    const { chromium } = require('playwright');
    const browser = await chromium.launch();
    const videoDir = join(workDir, 'video');
    const context = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        recordVideo: { dir: videoDir, size: { width: 1280, height: 800 } },
    });
    const page = await context.newPage();

    let current = null;
    page.on('console', message => {
        if (current && message.type() === 'error') {
            current.errors.push(message.text());
        }
    });
    page.on('pageerror', error => {
        if (current) current.errors.push(error.message);
    });

    try {
        for (const entry of entries) {
            current = {
                id: entry.id,
                title: entry.title,
                name: entry.name,
                errors: [],
                screenshot: `screenshots/${entry.id}.png`,
                passed: false,
            };
            result.pages.push(current);

            await page.goto(
                `${origin}/iframe.html?id=${entry.id}&viewMode=story`
            );
            const rendered = await page
                .waitForFunction(
                    () =>
                        document.body.classList.contains('sb-show-main') ||
                        document.body.classList.contains(
                            'sb-show-errordisplay'
                        ),
                    null,
                    { timeout: RENDER_TIMEOUT }
                )
                .then(() => true)
                .catch(() => false);

            if (!rendered) {
                current.errors.push(
                    `story did not render within ${RENDER_TIMEOUT / 1000}s`
                );
            } else if (
                await page.evaluate(() =>
                    document.body.classList.contains('sb-show-errordisplay')
                )
            ) {
                const message = await page
                    .locator('#error-message')
                    .innerText()
                    .catch(() => 'unknown error');
                current.errors.push(`Storybook error display: ${message}`);
            }

            // give fonts and late effects a moment so they show in the video
            await page.waitForTimeout(1000);
            await page.screenshot({
                path: join(outDir, current.screenshot),
                fullPage: true,
            });
            current.passed = current.errors.length === 0;
        }
    } finally {
        current = null;
        await context.close();
        await browser.close();
        server.close();
    }

    const [video] = existsSync(videoDir) ? readdirSync(videoDir) : [];
    if (video) renameSync(join(videoDir, video), join(outDir, 'video.webm'));
}

function serve(root) {
    const types = {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.mjs': 'text/javascript',
        '.css': 'text/css',
        '.json': 'application/json',
        '.svg': 'image/svg+xml',
        '.png': 'image/png',
        '.woff2': 'font/woff2',
    };
    const server = createServer((req, res) => {
        const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
        let file = normalize(join(root, path));
        if (!file.startsWith(root)) {
            res.writeHead(403).end();
            return;
        }
        if (existsSync(file) && statSync(file).isDirectory()) {
            file = join(file, 'index.html');
        }
        if (!existsSync(file)) {
            res.writeHead(404).end();
            return;
        }
        res.writeHead(200, {
            'Content-Type': types[extname(file)] ?? 'application/octet-stream',
        });
        createReadStream(file).pipe(res);
    });
    return new Promise(resolvePromise => {
        server.listen(0, '127.0.0.1', () => {
            const { port } = server.address();
            resolvePromise({ server, origin: `http://127.0.0.1:${port}` });
        });
    });
}

function run(command, commandArgs, { allowFailure = false } = {}) {
    const line = `$ ${command} ${commandArgs.join(' ')}`;
    console.log(line);
    buildLog.push(line);
    const output = spawnSync(command, commandArgs, {
        cwd: workDir,
        encoding: 'utf8',
        env: { ...process.env, CI: 'true', STORYBOOK_DISABLE_TELEMETRY: '1' },
        maxBuffer: 64 * 1024 * 1024,
    });
    const text = `${output.stdout ?? ''}${output.stderr ?? ''}`;
    process.stdout.write(text);
    buildLog.push(text);
    if (output.status !== 0 && !allowFailure) {
        throw new Error(
            `${command} ${commandArgs[0]} exited with ${output.status}`
        );
    }
    return { status: output.status, text };
}

function printSummary() {
    console.log(
        `\nStorybook ${sbMajor} + Tailwind v${twMajor}: ${result.passed ? 'PASSED' : 'FAILED'}`
    );
    for (const page of result.pages) {
        console.log(
            `  ${page.passed ? '✓' : '✗'} ${page.title} / ${page.name}`
        );
        for (const error of page.errors) console.log(`      ${error}`);
    }
    if (result.error) console.log(`  error: ${result.error}`);
}
