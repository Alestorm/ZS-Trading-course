import { fetchLivesFeed, getSecondsUntilNextDailySync } from '../utils/youtubeLives.ts';

interface ServerlessRequest {
  method?: string;
  url?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface ServerlessResponse {
  status?: (code: number) => ServerlessResponse;
  statusCode?: number;
  setHeader?: (name: string, value: string) => void;
  json?: (body: unknown) => void;
  end?: (chunk?: unknown) => void;
}

function parseIntParam(value: string | string[] | undefined): number | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== 'string' || raw.trim() === '') return undefined;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function sendResponse(res: ServerlessResponse, status: number, body: unknown, headers?: Record<string, string>) {
  if (headers && typeof res.setHeader === 'function') {
    for (const [key, value] of Object.entries(headers)) {
      res.setHeader(key, value);
    }
  }
  if (typeof res.setHeader === 'function') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
  }

  if (typeof res.status === 'function') {
    res.status(status);
  } else {
    res.statusCode = status;
  }

  if (typeof res.json === 'function') {
    return res.json(body);
  }

  if (typeof res.end === 'function') {
    return res.end(JSON.stringify(body));
  }
}

export default async function handler(req: ServerlessRequest, res: ServerlessResponse) {
  if (req.method === 'OPTIONS') {
    return sendResponse(res, 204, {}, {
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Cache-Control',
    });
  }

  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    return sendResponse(res, 405, { error: 'Método no permitido' }, { Allow: 'GET, HEAD' });
  }

  try {
    let queryParams: Record<string, string | string[] | undefined> = {};
    if (req.query && typeof req.query === 'object') {
      queryParams = req.query;
    } else if (req.url) {
      try {
        const urlObj = new URL(req.url, 'http://localhost');
        for (const [key, value] of urlObj.searchParams.entries()) {
          queryParams[key] = value;
        }
      } catch {
        // Fallback to empty queryParams
      }
    }

    const refreshParam = queryParams.refresh;
    const forceRefresh =
      refreshParam === '1' ||
      refreshParam === 'true' ||
      (Array.isArray(refreshParam) && refreshParam[0] === '1');

    const zcoinOffset = parseIntParam(queryParams.zcoinOffset);
    const zcoinCount = parseIntParam(queryParams.zcoinCount);
    const scottOffset = parseIntParam(queryParams.scottOffset);
    const scottCount = parseIntParam(queryParams.scottCount);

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

    const headers: Record<string, string> = {};
    if (forceRefresh) {
      headers['Cache-Control'] = 'no-store';
    } else {
      const sMaxAge = data.cacheTtlSeconds || getSecondsUntilNextDailySync();
      headers['Cache-Control'] = `public, s-maxage=${sMaxAge}, stale-while-revalidate=300`;
    }

    return sendResponse(res, 200, data, headers);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return sendResponse(res, 500, {
      error: 'Error interno en Vercel Function',
      details: msg,
    });
  }
}
