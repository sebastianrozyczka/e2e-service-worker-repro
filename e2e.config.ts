import type { E2EConfig } from 'e2e';
import { web } from '@e2e-dev/web';

export default {
  targets: [
    {
      engine: web({ userAgent: 'Mozilla/5.0 e2e-repro', locale: 'de-DE' }),
      app: {
        url: 'http://localhost:4517',
        command: { executable: 'node', args: ['server.ts'] },
        basicAuth: { username: 'user', password: 'repro-pass' },
      },
    },
  ],
} satisfies E2EConfig;
