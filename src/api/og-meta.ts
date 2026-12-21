import { getSeasonalMeta } from '../utils/seasonalTheme.ts';

interface ServerlessRequest {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
}

interface ServerlessResponse {
  status?: (code: number) => ServerlessResponse;
  statusCode?: number;
  setHeader?: (name: string, value: string) => void;
  send?: (body: string) => void;
  end?: (chunk?: unknown) => void;
}

function getHeader(
  headers: Record<string, string | string[] | undefined> | undefined,
  name: string
): string | undefined {
  if (!headers) return undefined;
  const val = headers[name] ?? headers[name.toLowerCase()];
  if (Array.isArray(val)) return val[0];
  return val;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export default function handler(req: ServerlessRequest, res: ServerlessResponse) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    if (typeof res.setHeader === 'function') {
      res.setHeader('Allow', 'GET, HEAD');
    }
    if (typeof res.status === 'function') {
      res.status(405);
    } else {
      res.statusCode = 405;
    }
    return typeof res.end === 'function' ? res.end('Method Not Allowed') : undefined;
  }

  const proto = (getHeader(req.headers, 'x-forwarded-proto') || 'https').split(',')[0].trim();
  const host = (
    getHeader(req.headers, 'x-forwarded-host') ||
    getHeader(req.headers, 'host') ||
    'zs-trading-course.vercel.app'
  )
    .split(',')[0]
    .trim();

  const origin = `${proto === 'http' ? 'http' : 'https'}://${host}`;
  const meta = getSeasonalMeta(new Date());
  const imageUrl = `${origin}${meta.imagePath}`;
  const safeTitle = escapeHtmlAttr(meta.title);
  const safeDesc = escapeHtmlAttr(meta.description);
  const safeSiteName = escapeHtmlAttr(meta.siteName);
  const safeImageUrl = escapeHtmlAttr(imageUrl);
  const safeOrigin = escapeHtmlAttr(`${origin}/`);
  const safeThemeColor = escapeHtmlAttr(meta.themeColor);

  const html = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDesc}" />
    <meta name="theme-color" content="${safeThemeColor}" />
    <link rel="canonical" href="${safeOrigin}" />

    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${safeSiteName}" />
    <meta property="og:url" content="${safeOrigin}" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:image" content="${safeImageUrl}" />
    <meta property="og:image:width" content="1280" />
    <meta property="og:image:height" content="720" />
    <meta property="og:image:type" content="image/jpeg" />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${safeImageUrl}" />
  </head>
  <body>
    <h1>${safeTitle}</h1>
    <p>${safeDesc}</p>
    <p><a href="${safeOrigin}">Abrir ZS Trading Academy</a></p>
  </body>
</html>`;

  if (typeof res.setHeader === 'function') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=3600');
  }

  if (typeof res.status === 'function') {
    res.status(200);
  } else {
    res.statusCode = 200;
  }

  if (typeof res.send === 'function') {
    return res.send(html);
  }
  if (typeof res.end === 'function') {
    return res.end(html);
  }
}
