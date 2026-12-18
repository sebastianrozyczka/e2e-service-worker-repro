import { createServer, type IncomingMessage } from 'node:http';

type Reply = { status: number; headers?: Record<string, string>; body: string };

const page = `<!doctype html>
<title>service worker repro</title>
<script>
  const fetchText = (path) => fetch(path).then((response) => response.text());

  const askWorker = (path) =>
    navigator.serviceWorker.ready.then(
      (registration) =>
        new Promise((resolve) => {
          const channel = new MessageChannel();
          channel.port1.addEventListener('message', (event) => resolve(event.data), { once: true });
          channel.port1.start();
          registration.active.postMessage(path, [channel.port2]);
        }),
    );

  // The worker fetches first, so it cannot reuse credentials the page already sent.
  window.fetchFromBoth = async (path) => {
    const worker = await askWorker(path);
    return { worker, page: await fetchText(path) };
  };

  const controlled = () =>
    navigator.serviceWorker.controller
      ? Promise.resolve()
      : new Promise((resolve) => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }));

  window.fetchThroughWorker = (path) =>
    controlled()
      .then(() => fetch(path, { headers: { 'x-through-worker': '1' } }))
      .then((response) => response.text());

  navigator.serviceWorker.register('/sw.js');
</script>`;

const worker = `
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  if (event.request.headers.has('x-through-worker')) event.respondWith(fetch(event.request));
});

self.addEventListener('message', (event) => {
  event.waitUntil(
    fetch(event.data)
      .then((response) => response.text())
      .then((text) => event.ports[0].postMessage(text)),
  );
});`;

const credentials = `Basic ${Buffer.from('user:repro-pass').toString('base64')}`;

const text = (body: string, headers: Record<string, string> = {}): Reply => ({ status: 200, headers, body });

const secret = (request: IncomingMessage): Reply =>
  request.headers.authorization === credentials
    ? text('secret')
    : { status: 401, headers: { 'www-authenticate': 'Basic realm="repro"' }, body: 'unauthorized' };

const routes: Record<string, (request: IncomingMessage) => Reply> = {
  '/': () => text(page, { 'content-type': 'text/html' }),
  '/sw.js': () => text(worker, { 'content-type': 'text/javascript' }),
  '/user-agent': (request) => text(request.headers['user-agent'] ?? ''),
  '/accept-language': (request) => text(request.headers['accept-language'] ?? ''),
  '/routed': () => text('network'),
  '/secret': secret,
};

const notFound = (): Reply => ({ status: 404, body: 'not found' });

createServer((request, response) => {
  const reply = (routes[request.url ?? ''] ?? notFound)(request);
  response.writeHead(reply.status, { 'cache-control': 'no-store', ...reply.headers }).end(reply.body);
}).listen(4517);
