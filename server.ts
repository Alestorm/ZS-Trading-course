import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import { fetchLivesFeed, getSecondsUntilNextDailySync } from './src/utils/youtubeLives.ts';
import ogMetaHandler from './src/api/og-meta.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number.parseInt(process.env.PORT ?? '3000', 10) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function parseQueryInt(value: unknown): number | undefined {
  if (typeof value !== 'string' || value.trim() === '') return undefined;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/og-meta', (req: Request, res: Response) => {
    ogMetaHandler(req, res);
  });

  app.get('/api/lives', async (req: Request, res: Response) => {
    try {
      const refreshQuery = req.query.refresh;
      const forceRefresh = refreshQuery === '1' || refreshQuery === 'true';

      const zcoinOffset = parseQueryInt(req.query.zcoinOffset);
      const zcoinCount = parseQueryInt(req.query.zcoinCount);
      const scottOffset = parseQueryInt(req.query.scottOffset);
      const scottCount = parseQueryInt(req.query.scottCount);

      const hasExplicitSlices =
        zcoinOffset !== undefined ||
        zcoinCount !== undefined ||
        scottOffset !== undefined ||
        scottCount !== undefined;

      const data = await fetchLivesFeed({
        apiKey: process.env.YOUTUBE_API_KEY,
        forceRefresh,
        maxPerChannel: 10,
        ...(hasExplicitSlices
          ? {
              channelSlices: {
                ZCoinTV: { offset: zcoinOffset ?? 0, count: zcoinCount ?? 10 },
                ScottFDX: { offset: scottOffset ?? 0, count: scottCount ?? 10 },
              },
            }
          : {}),
      });

      if (forceRefresh) {
        res.setHeader('Cache-Control', 'no-store');
      } else {
        const sMaxAge = data.cacheTtlSeconds || getSecondsUntilNextDailySync();
        res.setHeader('Cache-Control', `public, max-age=60, s-maxage=${sMaxAge}`);
      }
      res.status(200).json(data);
    } catch {
      res.status(502).json({
        error: 'No se pudieron consultar los directos de YouTube en este momento.',
      });
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtmlPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtmlPath)) {
        res.sendFile(indexHtmlPath);
      } else {
        res.status(404).send('Build no encontrado. Ejecuta npm run build.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ZS Curso server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
