# e2e service worker repro

On [e2e](https://github.com/e2e-inc/e2e)'s CDP Chromium engine, requests a service worker sends skip the target's `userAgent`, `locale` and `app.basicAuth`. No API key needed.

Issue: [e2e-inc/e2e#3421](https://github.com/e2e-inc/e2e/issues/3421)

```bash
npm install
npm test
```

`fetchFromBoth(path)` has the worker fetch `path`, then the page. `fetchThroughWorker(path)` sends a page fetch that the worker's `fetch` handler passes through.

| Request | Setting | Expected | Actual |
| --- | --- | --- | --- |
| worker's own | `userAgent` | `Mozilla/5.0 e2e-repro` | `HeadlessChrome/160…` |
| worker's own | `locale` | `Accept-Language: de-DE` | no header |
| page, through the worker | `userAgent` | `Mozilla/5.0 e2e-repro` | `HeadlessChrome/160…` |
| worker's own, first to `/secret` | `app.basicAuth` | `secret` | `unauthorized` (401) |

The page's own requests get all of these.

```
× tests/service-worker.e2e.ts:9 > a service worker sends the configured userAgent
  ASSERTION_FAILED: expected {"worker":"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/160.0.8195.19 Safari/537.36","page":"Mozilla/5.0 e2e-repro"} to equal {"worker":"Mozilla/5.0 e2e-repro","page":"Mozilla/5.0 e2e-repro"}
× tests/service-worker.e2e.ts:18 > a page fetch that a service worker passes through sends the configured userAgent
  ASSERTION_FAILED: expected "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/160.0.8195.19 Safari/537.36" to be "Mozilla/5.0 e2e-repro"
× tests/service-worker.e2e.ts:24 > a service worker sends the configured locale as Accept-Language
  ASSERTION_FAILED: expected {"worker":"","page":"de-DE"} to equal {"worker":"de-DE","page":"de-DE"}
× tests/service-worker.e2e.ts:33 > app.basicAuth answers a service worker 401 challenge
  ASSERTION_FAILED: expected {"worker":"unauthorized","page":"secret"} to equal {"worker":"secret","page":"secret"}
```

| Version | Result |
| --- | --- |
| e2e 0.27.0-nightly-20261218142821, @e2e-dev/web 0.18.0-nightly-20261218142821 (CDP) | 4 fail |
| e2e `main` at [`58a3979`](https://github.com/e2e-inc/e2e/commit/58a39793baa170fd7c8004e52d1bc7808fd13369) | same code |
| e2e 0.26.1 (Playwright) | 4 pass |

Checked on Node 24 and 26, HeadlessChrome 160.
