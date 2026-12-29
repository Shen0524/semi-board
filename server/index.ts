import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createBoardsRouter } from './routes/boards.js';
import { seedDemoBoardIfEmpty } from './seed.js';
import { createStore } from './storage/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main(): Promise<void> {
  const store = await createStore();
  await seedDemoBoardIfEmpty(store);

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', createBoardsRouter(store));

  // Locate built client bundle whether running via tsx (server/) or compiled node (dist/server/)
  const candidateClientDirs = [
    path.resolve(__dirname, '../client'),
    path.resolve(process.cwd(), 'dist/client'),
  ];
  const clientDir = candidateClientDirs.find((dir) =>
    fs.existsSync(path.join(dir, 'index.html'))
  );

  if (clientDir) {
    app.use(express.static(clientDir));
    app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
      res.sendFile(path.join(clientDir, 'index.html'));
    });
  } else {
    app.get('/', (_req, res) => {
      res.status(200).send('Semi Board API is running. Run npm run build to serve the UI.');
    });
  }

  const port = Number(process.env.PORT) || 8080;
  app.listen(port, '0.0.0.0', () => {
    console.log(
      `[Semi Board] Server listening on http://localhost:${port} (storage: ${store.mode})`
    );
  });
}

main().catch((err) => {
  console.error('[Semi Board] Fatal startup error:', err);
  process.exit(1);
});
