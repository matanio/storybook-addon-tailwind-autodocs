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
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

const ADDON_NAME = 'storybook-addon-tailwind-autodocs';
const ADDON_TAG = 'tailwind-autodocs';
const ADDON_LOG_ERROR = `[${ADDON_NAME}] Error`;
const TEMPLATE_DIR = join(dirname(fileURLToPath(import.meta.url)), 'template');
const RENDER_TIMEOUT = 30_000;
// custom values from the fixture's theme that each page must show
const EXPECTED_TEXT = {
    Colors: ['lagoon', 'coral', 'brand'],
    Typography: ['display'],
    Spacing: ['gutter'],
    Screens: ['tablet'],
    Shadows: ['glow'],
    'Border Radius': ['pill'],
    Opacity: ['faint'],
    Transitions: ['snappy', 'bounce'],
};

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

    // set up Tailwind the way each version's docs say, then register the
    // addon exactly as our README does: v3 lists the config file in stories,
    // v4 lists the CSS file (which the preview also imports for styling)
    const v3 = twMajor === '3';
    const themeFile = v3 ? '../tailwind.config.js' : '../src/index.css';
    const stylesheet = v3 ? '../src/tailwind.css' : '../src/index.css';
    if (v3) {
        rmSync(join(workDir, 'src/index.css'));
        writeFileSync(
            join(workDir, 'postcss.config.js'),
            `export default {
    plugins: {
        tailwindcss: {},
        autoprefixer: {},
    },
};
`
        );
    } else {
        rmSync(join(workDir, 'tailwind.config.js'));
        rmSync(join(workDir, 'src/tailwind.css'));
    }

    mkdirSync(join(workDir, '.storybook'), { recursive: true });
    writeFileSync(
        join(workDir, '.storybook/main.ts'),
        `import type { StorybookConfig } from '@storybook/react-vite';
${v3 ? '' : "import tailwindcss from '@tailwindcss/vite';\n"}
const config: StorybookConfig = {
    stories: ['../src/**/*.stories.@(ts|tsx)', '${themeFile}'],
    addons: ['@storybook/addon-docs', '${ADDON_NAME}'],
    framework: {
        name: '@storybook/react-vite',
        options: {},
    },${
        v3
            ? ''
            : `
    viteFinal: config => {
        config.plugins = [...(config.plugins ?? []), tailwindcss()];
        return config;
    },`
    }
};

export default config;
`
    );
    writeFileSync(
        join(workDir, '.storybook/preview.ts'),
        `import '${stylesheet}';

export default {};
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
        ...(v3 ? ['postcss@^8', 'autoprefixer@^10'] : ['@tailwindcss/vite@^4']),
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
    // CI runners need the browser's system libraries too; locally they
    // usually exist already and would need sudo
    run('npx', [
        'playwright',
        'install',
        ...(process.env.CI ? ['--with-deps'] : []),
        'chromium',
    ]);

    const require = createRequire(join(workDir, 'package.json'));
    for (const name of [
        ADDON_NAME,
        'storybook',
        '@storybook/react-vite',
        '@storybook/addon-docs',
        'tailwindcss',
        'vite',
        'react',
        'playwright',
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
                ui: `screenshots/${entry.id}--ui.png`,
                passed: false,
            };
            result.pages.push(current);

            // 1. the Storybook UI, as a user browses to the page
            await page.goto(`${origin}/?path=/story/${entry.id}`);
            const preview = await page
                .waitForSelector('#storybook-preview-iframe', {
                    timeout: RENDER_TIMEOUT,
                })
                .then(handle => handle.contentFrame())
                .catch(() => null);
            if (preview) {
                await checkRendered(preview, entry, current.errors);
            } else {
                current.errors.push('Storybook UI did not load the preview');
            }
            await page.waitForTimeout(1000);
            await page.screenshot({ path: join(outDir, current.ui) });

            // 2. the page on its own, for a full-length screenshot
            await page.goto(
                `${origin}/iframe.html?id=${entry.id}&viewMode=story`
            );
            await checkRendered(page.mainFrame(), entry, current.errors);
            // let late errors land on this page, not the next one
            await page.waitForTimeout(1000);
            await page.screenshot({
                path: join(outDir, current.screenshot),
                fullPage: true,
            });

            current.errors = [...new Set(current.errors)];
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

async function checkRendered(frame, entry, errors) {
    const rendered = await frame
        .waitForFunction(
            () =>
                document.body.classList.contains('sb-show-main') ||
                document.body.classList.contains('sb-show-errordisplay'),
            null,
            { timeout: RENDER_TIMEOUT }
        )
        .then(() => true)
        .catch(() => false);
    if (!rendered) {
        errors.push(`page did not render within ${RENDER_TIMEOUT / 1000}s`);
        return;
    }

    if (
        await frame.evaluate(() =>
            document.body.classList.contains('sb-show-errordisplay')
        )
    ) {
        const message = await frame
            .locator('#error-message')
            .innerText()
            .catch(() => 'unknown error');
        errors.push(`Storybook error display: ${message}`);
        return;
    }

    // the page must show the fixture's own theme, not an empty or default one
    const expected = EXPECTED_TEXT[entry.name] ?? [];
    const found = await frame
        .waitForFunction(
            words => {
                const text =
                    document.querySelector('#storybook-root')?.innerText ?? '';
                return (
                    text.trim().length > 0 &&
                    words.every(word => text.includes(word))
                );
            },
            expected,
            { timeout: RENDER_TIMEOUT }
        )
        .then(() => true)
        .catch(() => false);
    if (!found) {
        errors.push(
            expected.length
                ? `page is missing the fixture's theme values: ${expected.join(', ')}`
                : 'page rendered no content'
        );
    }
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
        let path;
        try {
            path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
        } catch {
            res.writeHead(400).end();
            return;
        }
        let file = normalize(join(root, path));
        if (file !== root && !file.startsWith(root + sep)) {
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
        createReadStream(file)
            .on('error', () => res.end())
            .pipe(res);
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
