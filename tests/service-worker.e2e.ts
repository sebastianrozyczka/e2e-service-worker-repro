import { test } from '@e2e-dev/web';
import { expect } from 'e2e';

type Bodies = { worker: string; page: string };

test('a service worker sends the configured userAgent', async ({ app, screen }) => {
  await app.open();
  // Fails: the worker sends Chromium's own HeadlessChrome user agent.
  expect(await screen.evaluate<Bodies, string>('fetchFromBoth', '/user-agent')).toEqual({
    worker: 'Mozilla/5.0 e2e-repro',
    page: 'Mozilla/5.0 e2e-repro',
  });
});

test('a service worker sends the configured locale as Accept-Language', async ({ app, screen }) => {
  await app.open();
  // Fails: the worker sends no Accept-Language header.
  expect(await screen.evaluate<Bodies, string>('fetchFromBoth', '/accept-language')).toEqual({
    worker: 'de-DE',
    page: 'de-DE',
  });
});

test('context.route fulfills a service worker fetch', async ({ app, screen, context }) => {
  await context.route('**/routed', (route) => route.fulfill({ body: 'routed' }));
  await app.open();
  // Fails: the worker's request skips the route and reaches the server.
  expect(await screen.evaluate<Bodies, string>('fetchFromBoth', '/routed')).toEqual({
    worker: 'routed',
    page: 'routed',
  });
});

test('context.route fulfills a page fetch that a service worker passes through', async ({ app, screen, context }) => {
  await context.route('**/routed', (route) => route.fulfill({ body: 'routed' }));
  await app.open();
  // Fails: the page's mock is skipped and the server answers.
  expect(await screen.evaluate<string, string>('fetchThroughWorker', '/routed')).toBe('routed');
});

test('a page fetch that a service worker passes through sends the configured userAgent', async ({ app, screen }) => {
  await app.open();
  // Fails: the request goes out with Chromium's own HeadlessChrome user agent.
  expect(await screen.evaluate<string, string>('fetchThroughWorker', '/user-agent')).toBe('Mozilla/5.0 e2e-repro');
});

test('app.basicAuth answers a service worker 401 challenge', async ({ app, screen }) => {
  await app.open();
  // Fails: the worker gets the 401 body.
  expect(await screen.evaluate<Bodies, string>('fetchFromBoth', '/secret')).toEqual({
    worker: 'secret',
    page: 'secret',
  });
});
