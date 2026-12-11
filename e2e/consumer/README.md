# Consumer install test

Installs the packed addon into a fresh React + Vite + Storybook project, the way a user would, then builds that project's Storybook and opens every page the addon generated in headless Chromium. It fails on build errors, addon errors in the build log, Storybook error screens and console errors, and saves a screenshot of each page plus a video of the run.

CI runs it for every PR across Storybook 9 and 10 × Tailwind v3 (`tailwind.config.js`) and v4 (CSS `@theme`), and posts the pass/fail grid on the PR.

Run it locally (needs network access for `npm install`):

```sh
npm run build
npm pack --pack-destination packed
node e2e/consumer/run.mjs --tarball packed/storybook-addon-tailwind-autodocs-*.tgz --storybook 9 --tailwind 4 --out consumer-results
```

Add `--keep` to keep the generated project (its path is printed in the log).
