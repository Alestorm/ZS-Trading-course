// src/utils/seasonalTheme.ts
function getSeasonalThemeForDate(date = /* @__PURE__ */ new Date()) {
  const month = date.getMonth();
  const day = date.getDate();
  if (month === 11 && day >= 20 && day <= 29) {
    return "christmas";
  }
  if (month === 11 && day >= 30 || month === 0 && day <= 2) {
    return "newyear";
  }
  return "none";
}
function getDisplayYear(date = /* @__PURE__ */ new Date()) {
  return date.getFullYear();
}
function getSeasonalMeta(date = /* @__PURE__ */ new Date()) {
  const season = getSeasonalThemeForDate(date);
  const year = getDisplayYear(date);
  const month = date.getMonth();
  const celebrationYear = season === "newyear" && month === 11 ? year + 1 : year;
  const siteName = "ZS Trading Academy";
  if (season === "christmas") {
    return {
      season,
      year,
      celebrationYear,
      title: `ZS Trading Academy \u2014 Videoteca Navidad ${year}`,
      description: `Edici\xF3n especial de Navidad ${year}. Explora clases de trading e inversi\xF3n organizadas por categor\xEDas, niveles, directos y roadmap de estudio.`,
      themeColor: "#dc2626",
      imagePath: "/og/christmas.jpg",
      siteName
    };
  }
  if (season === "newyear") {
    return {
      season,
      year,
      celebrationYear,
      title: `ZS Trading Academy \u2014 Videoteca A\xF1o Nuevo ${celebrationYear}`,
      description: `\xA1Feliz A\xF1o Nuevo ${celebrationYear}! Explora clases de trading e inversi\xF3n organizadas por categor\xEDas, niveles, directos y roadmap de estudio.`,
      themeColor: "#facc15",
      imagePath: "/og/newyear.jpg",
      siteName
    };
  }
  return {
    season,
    year,
    celebrationYear,
    title: `ZS Trading Academy \u2014 Videoteca ${year}`,
    description: "Cat\xE1logo interactivo de videos educativos sobre trading e inversi\xF3n organizados por categor\xEDas, niveles y roadmap de estudio.",
    themeColor: "#18181b",
    imagePath: "/og/standard.jpg",
    siteName
  };
}

// src/api/og-meta.ts
function getHeader(headers, name) {
  if (!headers) return void 0;
  const val = headers[name] ?? headers[name.toLowerCase()];
  if (Array.isArray(val)) return val[0];
  return val;
}
function escapeHtmlAttr(value) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function handler(req, res) {
  if (req.method && req.method !== "GET" && req.method !== "HEAD") {
    if (typeof res.setHeader === "function") {
      res.setHeader("Allow", "GET, HEAD");
    }
    if (typeof res.status === "function") {
      res.status(405);
    } else {
      res.statusCode = 405;
    }
    return typeof res.end === "function" ? res.end("Method Not Allowed") : void 0;
  }
  const proto = (getHeader(req.headers, "x-forwarded-proto") || "https").split(",")[0].trim();
  const host = (getHeader(req.headers, "x-forwarded-host") || getHeader(req.headers, "host") || "zs-trading-course.vercel.app").split(",")[0].trim();
  const origin = `${proto === "http" ? "http" : "https"}://${host}`;
  const meta = getSeasonalMeta(/* @__PURE__ */ new Date());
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
  if (typeof res.setHeader === "function") {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=1800, stale-while-revalidate=3600");
  }
  if (typeof res.status === "function") {
    res.status(200);
  } else {
    res.statusCode = 200;
  }
  if (typeof res.send === "function") {
    return res.send(html);
  }
  if (typeof res.end === "function") {
    return res.end(html);
  }
}
export {
  handler as default
};
