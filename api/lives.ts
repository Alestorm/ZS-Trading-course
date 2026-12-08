import { fetchLivesFeed, getSecondsUntilNextDailySync } from '../src/utils/youtubeLives.ts';

interface ServerlessRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  setHeader: (name: string, value: string) => void;
  json: (body: unknown) => void;
}

function parseIntParam(value: string | string[] | undefined): number | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== 'string' || raw.trim() === '') return undefined;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export default async function handler(req: ServerlessRequest, res: ServerlessResponse) {
  if (req.method && req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Método no permitido' });
  }

  try {
    const refreshParam = req.query?.refresh;
    const forceRefresh =
      refreshParam === '1' ||
      refreshParam === 'true' ||
      (Array.isArray(refreshParam) && refreshParam[0] === '1');

    const zcoinOffset = parseIntParam(req.query?.zcoinOffset);
    const zcoinCount = parseIntParam(req.query?.zcoinCount);
    const scottOffset = parseIntParam(req.query?.scottOffset);
    const scottCount = parseIntParam(req.query?.scottCount);

    const hasExplicitSlices =
      zcoinOffset !== undefined ||
      zcoinCount !== undefined ||
      scottOffset !== undefined ||
      scottCount !== undefined;

    const apiKey = process.env.YOUTUBE_API_KEY;
    const data = await fetchLivesFeed({
      apiKey,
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
      res.setHeader('Cache-Control', `public, s-maxage=${sMaxAge}, stale-while-revalidate=300`);
    }

    return res.status(200).json(data);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return res.status(500).json({
      error: 'Error interno en Vercel Function',
      details: msg,
    });
  }
}
