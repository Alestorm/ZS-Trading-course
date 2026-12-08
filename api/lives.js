// src/utils/youtubeLives.ts
var TRACKED_LIVE_CHANNELS = [
  {
    key: "ZCoinTV",
    name: "ZCoinTV",
    handle: "@ZCoinTV",
    channelId: "UCLEHjQNKNwREMX-si8Q1d5A",
    uploadsPlaylistId: "UULEHjQNKNwREMX-si8Q1d5A"
  },
  {
    key: "ScottFDX",
    name: "ScottFDX",
    handle: "@ScottFDX",
    channelId: "UCYR3Z8-mdAJaazfArFtz-6w",
    uploadsPlaylistId: "UUYR3Z8-mdAJaazfArFtz-6w"
  }
];
var DAILY_SYNC_UTC_HOUR = 18;
var DAILY_SYNC_UTC_MINUTE = 5;
var MAX_LIVES_PER_CHANNEL = 50;
var ONE_DAY_MS = 24 * 60 * 60 * 1e3;
var FORCE_REFRESH_COOLDOWN_MS = 30 * 1e3;
var CHAPTER_CACHE_TTL_MS = 12 * 60 * 60 * 1e3;
var FETCH_TIMEOUT_MS = 6500;
var YOUTUBE_VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;
function getLatestDailySyncCutoffMs(nowMs = Date.now()) {
  const d = new Date(nowMs);
  const todayCutoff = Date.UTC(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate(),
    DAILY_SYNC_UTC_HOUR,
    DAILY_SYNC_UTC_MINUTE,
    0,
    0
  );
  return nowMs >= todayCutoff ? todayCutoff : todayCutoff - ONE_DAY_MS;
}
function getNextDailySyncMs(nowMs = Date.now()) {
  return getLatestDailySyncCutoffMs(nowMs) + ONE_DAY_MS;
}
function getSecondsUntilNextDailySync(nowMs = Date.now()) {
  const diffSeconds = Math.floor((getNextDailySyncMs(nowMs) - nowMs) / 1e3);
  return Math.max(60, diffSeconds);
}
var feedSliceCache = /* @__PURE__ */ new Map();
var chapterHtmlCache = /* @__PURE__ */ new Map();
var BROWSER_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  "Accept-Language": "es-ES,es;q=0.9,en;q=0.8"
};
function isValidYouTubeVideoId(videoId) {
  return YOUTUBE_VIDEO_ID_PATTERN.test(videoId);
}
function buildYouTubeTimestampUrl(videoId, seconds) {
  const safeId = isValidYouTubeVideoId(videoId) ? videoId : "";
  if (!safeId) return "https://www.youtube.com/";
  const safeSeconds = Math.max(0, Math.floor(seconds));
  if (safeSeconds === 0) {
    return `https://www.youtube.com/watch?v=${safeId}`;
  }
  return `https://www.youtube.com/watch?v=${safeId}&t=${safeSeconds}s`;
}
function parseClockLabelToSeconds(label) {
  const cleaned = label.trim();
  if (!/^\d{1,2}(:\d{2}){1,2}$/.test(cleaned)) return 0;
  const parts = cleaned.split(":").map((n) => Number.parseInt(n, 10));
  if (parts.some((n) => Number.isNaN(n) || n < 0)) return 0;
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return 0;
}
function formatTimestampSeconds(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor(safe % 3600 / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${minutes}:${String(secs).padStart(2, "0")}`;
}
function parseIso8601Duration(isoDuration) {
  if (!isoDuration || typeof isoDuration !== "string") return 0;
  const match = isoDuration.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return 0;
  const hours = Number.parseInt(match[1] ?? "0", 10);
  const minutes = Number.parseInt(match[2] ?? "0", 10);
  const seconds = Number.parseInt(match[3] ?? "0", 10);
  return hours * 3600 + minutes * 60 + seconds;
}
function parseTimestampsFromDescription(description, videoId) {
  if (!description || !isValidYouTubeVideoId(videoId)) return [];
  const lines = description.split(/\r?\n/);
  const seenSeconds = /* @__PURE__ */ new Set();
  const results = [];
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const leadingMatch = line.match(
      /^(?:[-*•\u2022>\s]*[\[(]?)((?:\d{1,2}:)?\d{1,2}:\d{2})(?:[\])]?)(?:\s*[-–—:|•]?\s*)(.+)$/
    );
    const trailingMatch = !leadingMatch ? line.match(/^(?:[-*•\s]*)(.+?)\s+[\[(]?((?:\d{1,2}:)?\d{1,2}:\d{2})[\])]?$/) : null;
    let clockStr = "";
    let rawTitle = "";
    if (leadingMatch) {
      clockStr = leadingMatch[1];
      rawTitle = leadingMatch[2];
    } else if (trailingMatch && !/^https?:\/\//i.test(trailingMatch[1])) {
      rawTitle = trailingMatch[1];
      clockStr = trailingMatch[2];
    } else {
      continue;
    }
    const seconds = parseClockLabelToSeconds(clockStr);
    const cleanedTitle = rawTitle.replace(/^[-–—:|•\s]+/, "").replace(/\s+/g, " ").trim();
    if (!cleanedTitle || cleanedTitle.length < 2) continue;
    if (/^https?:\/\//i.test(cleanedTitle)) continue;
    if (seenSeconds.has(seconds)) continue;
    seenSeconds.add(seconds);
    results.push({
      timeLabel: formatTimestampSeconds(seconds),
      seconds,
      title: cleanedTitle,
      url: buildYouTubeTimestampUrl(videoId, seconds)
    });
  }
  return results.sort((a, b) => a.seconds - b.seconds);
}
function extractYtInitialDataJson(html) {
  const markers = ["var ytInitialData = ", 'window["ytInitialData"] = ', "ytInitialData = "];
  for (const marker of markers) {
    const start = html.indexOf(marker);
    if (start === -1) continue;
    const jsonStart = html.indexOf("{", start + marker.length);
    if (jsonStart === -1) continue;
    const scriptEnd = html.indexOf(";</script>", jsonStart);
    const lineEnd = html.indexOf(";\n", jsonStart);
    const end = scriptEnd !== -1 && (lineEnd === -1 || scriptEnd < lineEnd) ? scriptEnd : lineEnd;
    if (end === -1) continue;
    try {
      return JSON.parse(html.slice(jsonStart, end));
    } catch {
      continue;
    }
  }
  return null;
}
function extractRunsOrSimpleText(node) {
  if (!node || typeof node !== "object") return "";
  const record = node;
  if (typeof record.simpleText === "string") return record.simpleText.trim();
  if (typeof record.content === "string") return record.content.trim();
  if (Array.isArray(record.runs)) {
    return record.runs.map((r) => r && typeof r === "object" && typeof r.text === "string" ? r.text : "").join("").trim();
  }
  return "";
}
function extractChaptersFromWatchHtml(html, videoId) {
  if (!html || !isValidYouTubeVideoId(videoId)) return [];
  const data = extractYtInitialDataJson(html);
  if (!data) return [];
  const seenSeconds = /* @__PURE__ */ new Set();
  const chapters = [];
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }
    const obj = node;
    if (obj.chapterRenderer && typeof obj.chapterRenderer === "object") {
      const ch = obj.chapterRenderer;
      const title = extractRunsOrSimpleText(ch.title);
      const startMs = typeof ch.timeRangeStartMillis === "number" ? ch.timeRangeStartMillis : Number.NaN;
      if (title && Number.isFinite(startMs) && startMs >= 0) {
        const seconds = Math.floor(startMs / 1e3);
        if (!seenSeconds.has(seconds)) {
          seenSeconds.add(seconds);
          chapters.push({
            timeLabel: formatTimestampSeconds(seconds),
            seconds,
            title,
            url: buildYouTubeTimestampUrl(videoId, seconds)
          });
        }
      }
    }
    for (const val of Object.values(obj)) {
      if (val && typeof val === "object") walk(val);
    }
  };
  walk(data);
  return chapters.sort((a, b) => a.seconds - b.seconds);
}
function extractStreamsFromChannelHtml(html) {
  const data = extractYtInitialDataJson(html);
  if (!data) return [];
  const results = [];
  const seen = /* @__PURE__ */ new Set();
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }
    const obj = node;
    if (obj.lockupViewModel && typeof obj.lockupViewModel === "object") {
      const vm = obj.lockupViewModel;
      const contentId = typeof vm.contentId === "string" ? vm.contentId : "";
      if (isValidYouTubeVideoId(contentId) && !seen.has(contentId)) {
        seen.add(contentId);
        const metadataVm = vm.metadata?.lockupMetadataViewModel;
        const title = extractRunsOrSimpleText(metadataVm?.title);
        let badgeText = "";
        let badgeStyle = "";
        const contentImage = vm.contentImage;
        const thumbVm = contentImage?.thumbnailViewModel;
        const overlays = Array.isArray(thumbVm?.overlays) ? thumbVm.overlays : [];
        for (const ov of overlays) {
          if (!ov || typeof ov !== "object") continue;
          const bottomOv = ov.thumbnailBottomOverlayViewModel;
          const badges = Array.isArray(bottomOv?.badges) ? bottomOv.badges : [];
          for (const b of badges) {
            const bVm = b?.thumbnailBadgeViewModel;
            if (bVm) {
              if (typeof bVm.text === "string") badgeText = bVm.text.trim();
              if (typeof bVm.badgeStyle === "string") badgeStyle = bVm.badgeStyle;
            }
          }
        }
        const isLive = badgeStyle.includes("LIVE") || /^(en vivo|en directo|live)$/i.test(badgeText);
        const isUpcoming = badgeStyle.includes("UPCOMING") || /próximamente|upcoming/i.test(badgeText);
        const status = isLive ? "live" : isUpcoming ? "upcoming" : "ended";
        const durationSeconds = !isLive && !isUpcoming ? parseClockLabelToSeconds(badgeText) : 0;
        let publishedText = "";
        const metaRows = metadataVm?.metadata?.contentMetadataViewModel?.metadataRows;
        if (Array.isArray(metaRows)) {
          const texts = [];
          for (const row of metaRows) {
            const parts = row?.metadataParts;
            if (Array.isArray(parts)) {
              for (const p of parts) {
                const t = extractRunsOrSimpleText(p?.text);
                if (t) texts.push(t);
              }
            }
          }
          publishedText = texts.join(" \xB7 ");
        }
        results.push({
          videoId: contentId,
          title: title || "Directo de Trading",
          status,
          durationSeconds,
          durationLabel: isLive ? "EN VIVO" : durationSeconds > 0 ? formatTimestampSeconds(durationSeconds) : "",
          thumbnailUrl: `https://i.ytimg.com/vi/${contentId}/hqdefault.jpg`,
          publishedText
        });
      }
    }
    if (obj.videoRenderer && typeof obj.videoRenderer === "object") {
      const vr = obj.videoRenderer;
      const videoId = typeof vr.videoId === "string" ? vr.videoId : "";
      if (isValidYouTubeVideoId(videoId) && !seen.has(videoId)) {
        seen.add(videoId);
        const title = extractRunsOrSimpleText(vr.title);
        const lengthText = extractRunsOrSimpleText(vr.lengthText);
        const badgesJson = JSON.stringify(vr.badges ?? []).toLowerCase();
        const overlaysJson = JSON.stringify(vr.thumbnailOverlays ?? []).toLowerCase();
        const isLive = overlaysJson.includes('"style":"live"') || badgesJson.includes("en vivo") || badgesJson.includes("en directo") || badgesJson.includes('"live"');
        const isUpcoming = Boolean(vr.upcomingEventData);
        const status = isLive ? "live" : isUpcoming ? "upcoming" : "ended";
        const durationSeconds = !isLive && !isUpcoming ? parseClockLabelToSeconds(lengthText) : 0;
        results.push({
          videoId,
          title: title || "Directo de Trading",
          status,
          durationSeconds,
          durationLabel: isLive ? "EN VIVO" : durationSeconds > 0 ? formatTimestampSeconds(durationSeconds) : "",
          thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          publishedText: extractRunsOrSimpleText(vr.publishedTimeText)
        });
      }
    }
    for (const val of Object.values(obj)) {
      if (val && typeof val === "object") walk(val);
    }
  };
  walk(data);
  return results;
}
async function fetchWithTimeout(url, headers = BROWSER_HEADERS, timeoutMs = FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { headers, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}
async function getWatchChaptersCached(videoId) {
  if (!isValidYouTubeVideoId(videoId)) return [];
  const cached = chapterHtmlCache.get(videoId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.timestamps;
  }
  try {
    const res = await fetchWithTimeout(
      `https://www.youtube.com/watch?v=${videoId}`,
      BROWSER_HEADERS,
      4500
    );
    if (!res.ok) return [];
    const html = await res.text();
    const chapters = extractChaptersFromWatchHtml(html, videoId);
    chapterHtmlCache.set(videoId, {
      timestamps: chapters,
      expiresAt: Date.now() + CHAPTER_CACHE_TTL_MS
    });
    return chapters;
  } catch {
    return [];
  }
}
async function fetchChannelRssDates(channelId) {
  const map = /* @__PURE__ */ new Map();
  try {
    const res = await fetchWithTimeout(
      `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`,
      BROWSER_HEADERS,
      4500
    );
    if (!res.ok) return map;
    const xml = await res.text();
    const entries = xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g);
    for (const match of entries) {
      const entry = match[1];
      const videoId = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1]?.trim() ?? "";
      if (!isValidYouTubeVideoId(videoId)) continue;
      const publishedAt = entry.match(/<published>([^<]+)<\/published>/)?.[1]?.trim() ?? "";
      const rawTitle = entry.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.trim() ?? "";
      const rawDesc = entry.match(/<media:description>([\s\S]*?)<\/media:description>/)?.[1]?.trim() ?? "";
      map.set(videoId, {
        publishedAt,
        title: decodeXmlEntities(rawTitle),
        description: decodeXmlEntities(rawDesc)
      });
    }
  } catch {
  }
  return map;
}
function decodeXmlEntities(input) {
  return input.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}
async function fetchChannelLivesViaApi(channel, apiKey, offset, count) {
  if (count <= 0 || offset >= MAX_LIVES_PER_CHANNEL) {
    return { items: [], hasMore: false };
  }
  try {
    const targetTotalLiveNeeded = Math.min(MAX_LIVES_PER_CHANNEL + 1, offset + count + 1);
    const maxPlaylistPages = targetTotalLiveNeeded <= 15 ? 1 : targetTotalLiveNeeded <= 35 ? 2 : 3;
    const [streamsRes, firstPlaylistRes] = await Promise.all([
      fetchWithTimeout(
        `https://www.youtube.com/${channel.handle}/streams`,
        BROWSER_HEADERS,
        5e3
      ).catch(() => null),
      fetchWithTimeout(
        `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId=${encodeURIComponent(
          channel.uploadsPlaylistId
        )}&maxResults=50&key=${encodeURIComponent(apiKey)}`,
        { Accept: "application/json" },
        6e3
      )
    ]);
    const streamsHtml = streamsRes && streamsRes.ok ? await streamsRes.text() : "";
    const streamStubs = streamsHtml ? extractStreamsFromChannelHtml(streamsHtml) : [];
    const streamBadgeMap = new Map(streamStubs.map((s) => [s.videoId, s]));
    const candidateIds = [];
    const seenIds = /* @__PURE__ */ new Set();
    for (const stub of streamStubs) {
      if (!seenIds.has(stub.videoId)) {
        seenIds.add(stub.videoId);
        candidateIds.push(stub.videoId);
      }
    }
    let warning;
    let nextPageToken;
    if (firstPlaylistRes.ok) {
      const playlistJson = await firstPlaylistRes.json();
      nextPageToken = playlistJson.nextPageToken;
      for (const entry of playlistJson.items ?? []) {
        const vid = entry.contentDetails?.videoId ?? "";
        if (isValidYouTubeVideoId(vid) && !seenIds.has(vid)) {
          seenIds.add(vid);
          candidateIds.push(vid);
        }
      }
    } else {
      warning = `YouTube API devolvi\xF3 estado ${firstPlaylistRes.status} para ${channel.handle}.`;
    }
    let pageCount = 1;
    while (nextPageToken && pageCount < maxPlaylistPages && candidateIds.length < targetTotalLiveNeeded * 2) {
      pageCount += 1;
      const pageRes = await fetchWithTimeout(
        `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId=${encodeURIComponent(
          channel.uploadsPlaylistId
        )}&maxResults=50&pageToken=${encodeURIComponent(nextPageToken)}&key=${encodeURIComponent(apiKey)}`,
        { Accept: "application/json" },
        6e3
      ).catch(() => null);
      if (!pageRes || !pageRes.ok) break;
      const pageJson = await pageRes.json();
      nextPageToken = pageJson.nextPageToken;
      for (const entry of pageJson.items ?? []) {
        const vid = entry.contentDetails?.videoId ?? "";
        if (isValidYouTubeVideoId(vid) && !seenIds.has(vid)) {
          seenIds.add(vid);
          candidateIds.push(vid);
        }
      }
    }
    if (candidateIds.length === 0) {
      return { items: [], hasMore: false, warning };
    }
    const allLiveEntries = [];
    for (let start = 0; start < candidateIds.length; start += 50) {
      const chunk = candidateIds.slice(start, start + 50);
      const videosRes = await fetchWithTimeout(
        `https://www.googleapis.com/youtube/v3/videos?part=snippet,liveStreamingDetails,contentDetails,statistics&id=${encodeURIComponent(
          chunk.join(",")
        )}&key=${encodeURIComponent(apiKey)}`,
        { Accept: "application/json" },
        6e3
      );
      if (!videosRes.ok) {
        throw new Error(`YouTube videos.list respondi\xF3 con ${videosRes.status}`);
      }
      const videosJson = await videosRes.json();
      for (const item of videosJson.items ?? []) {
        if (Boolean(item.liveStreamingDetails) && isValidYouTubeVideoId(item.id)) {
          allLiveEntries.push(item);
        }
      }
      if (allLiveEntries.length >= targetTotalLiveNeeded) {
        break;
      }
    }
    const cappedEntries = allLiveEntries.slice(0, MAX_LIVES_PER_CHANNEL);
    const slicedEntries = cappedEntries.slice(offset, offset + count);
    const hasMore = offset + slicedEntries.length < cappedEntries.length && offset + slicedEntries.length < MAX_LIVES_PER_CHANNEL;
    const enrichedItems = await Promise.all(
      slicedEntries.map(async (item) => {
        const snippet = item.snippet ?? {};
        const liveDetails = item.liveStreamingDetails ?? {};
        const stub = streamBadgeMap.get(item.id);
        let status = "ended";
        if (snippet.liveBroadcastContent === "live" || stub?.status === "live") {
          status = "live";
        } else if (snippet.liveBroadcastContent === "upcoming" || stub?.status === "upcoming") {
          status = "upcoming";
        }
        if (liveDetails.actualEndTime) {
          status = "ended";
        }
        const durationSeconds = parseIso8601Duration(item.contentDetails?.duration);
        const description = snippet.description ?? "";
        let timestamps = parseTimestampsFromDescription(description, item.id);
        let timestampsSource = timestamps.length > 0 ? "description" : "none";
        if (timestamps.length === 0 && status === "ended") {
          const chapters = await getWatchChaptersCached(item.id);
          if (chapters.length > 0) {
            timestamps = chapters;
            timestampsSource = "chapters";
          }
        }
        const thumbUrl = snippet.thumbnails?.high?.url || snippet.thumbnails?.medium?.url || `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`;
        const concurrentViewers = liveDetails.concurrentViewers ? Number.parseInt(liveDetails.concurrentViewers, 10) : null;
        return {
          videoId: item.id,
          channelKey: channel.key,
          channelName: channel.name,
          channelHandle: channel.handle,
          title: snippet.title ?? stub?.title ?? "Directo de Trading",
          url: buildYouTubeTimestampUrl(item.id, 0),
          thumbnailUrl: thumbUrl,
          status,
          publishedAt: liveDetails.actualStartTime ?? snippet.publishedAt ?? liveDetails.scheduledStartTime ?? "",
          actualStartTime: liveDetails.actualStartTime ?? null,
          actualEndTime: liveDetails.actualEndTime ?? null,
          scheduledStartTime: liveDetails.scheduledStartTime ?? null,
          durationSeconds,
          durationLabel: status === "live" ? "EN VIVO" : status === "upcoming" ? "PROGRAMADO" : durationSeconds > 0 ? formatTimestampSeconds(durationSeconds) : stub?.durationLabel ?? "",
          viewCount: Number.parseInt(item.statistics?.viewCount ?? "0", 10) || 0,
          concurrentViewers: Number.isFinite(concurrentViewers ?? NaN) ? concurrentViewers : null,
          timestamps,
          timestampsSource
        };
      })
    );
    return { items: enrichedItems, hasMore, warning };
  } catch {
    return await fetchChannelLivesFallback(channel, offset, count);
  }
}
async function fetchChannelLivesFallback(channel, offset, count) {
  if (count <= 0 || offset >= MAX_LIVES_PER_CHANNEL) {
    return { items: [], hasMore: false };
  }
  const [allParsedStubs, rssMap] = await Promise.all([
    (async () => {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const res = await fetchWithTimeout(
            `https://www.youtube.com/${channel.handle}/streams`,
            BROWSER_HEADERS,
            9e3
          );
          if (res.ok) {
            const html = await res.text();
            const parsed = extractStreamsFromChannelHtml(html);
            if (parsed.length > 0) {
              return parsed;
            }
          }
        } catch {
        }
      }
      return [];
    })(),
    fetchChannelRssDates(channel.channelId)
  ]);
  let availableStubs = allParsedStubs;
  if (availableStubs.length === 0 && rssMap.size > 0) {
    availableStubs = Array.from(rssMap.entries()).map(([videoId, rss]) => ({
      videoId,
      title: rss.title || "Directo de Trading",
      status: "ended",
      durationSeconds: 0,
      durationLabel: "",
      thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      publishedText: rss.publishedAt
    }));
  }
  const cappedStubs = availableStubs.slice(0, MAX_LIVES_PER_CHANNEL);
  const slicedStubs = cappedStubs.slice(offset, offset + count);
  const hasMore = offset + slicedStubs.length < cappedStubs.length && offset + slicedStubs.length < MAX_LIVES_PER_CHANNEL;
  const items = await Promise.all(
    slicedStubs.map(async (stub) => {
      const rss = rssMap.get(stub.videoId);
      let timestamps = rss ? parseTimestampsFromDescription(rss.description, stub.videoId) : [];
      let timestampsSource = timestamps.length > 0 ? "description" : "none";
      if (timestamps.length === 0 && stub.status === "ended") {
        const chapters = await getWatchChaptersCached(stub.videoId);
        if (chapters.length > 0) {
          timestamps = chapters;
          timestampsSource = "chapters";
        }
      }
      return {
        videoId: stub.videoId,
        channelKey: channel.key,
        channelName: channel.name,
        channelHandle: channel.handle,
        title: stub.title || rss?.title || "Directo de Trading",
        url: buildYouTubeTimestampUrl(stub.videoId, 0),
        thumbnailUrl: stub.thumbnailUrl,
        status: stub.status,
        publishedAt: rss?.publishedAt || "",
        actualStartTime: null,
        actualEndTime: null,
        scheduledStartTime: null,
        durationSeconds: stub.durationSeconds,
        durationLabel: stub.durationLabel,
        viewCount: 0,
        concurrentViewers: null,
        timestamps,
        timestampsSource
      };
    })
  );
  return { items, hasMore };
}
function sortLiveItems(items) {
  const statusWeight = {
    live: 0,
    upcoming: 1,
    ended: 2
  };
  return [...items].sort((a, b) => {
    const statusDiff = statusWeight[a.status] - statusWeight[b.status];
    if (statusDiff !== 0) return statusDiff;
    const timeA = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const timeB = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    if (timeA !== timeB) return timeB - timeA;
    return 0;
  });
}
function clampPaginationCount(value, fallback) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(20, Math.floor(value)));
}
function clampPaginationOffset(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(MAX_LIVES_PER_CHANNEL, Math.floor(value)));
}
async function fetchLivesFeed(options = {}) {
  const apiKey = options.apiKey?.trim() ?? "";
  const defaultPerChannel = clampPaginationCount(options.maxPerChannel, 10);
  const slices = {
    ZCoinTV: {
      offset: clampPaginationOffset(options.channelSlices?.ZCoinTV?.offset),
      count: clampPaginationCount(options.channelSlices?.ZCoinTV?.count, defaultPerChannel)
    },
    ScottFDX: {
      offset: clampPaginationOffset(options.channelSlices?.ScottFDX?.offset),
      count: clampPaginationCount(options.channelSlices?.ScottFDX?.count, defaultPerChannel)
    }
  };
  const cacheKey = `${apiKey ? "api" : "fb"}:${slices.ZCoinTV.offset}:${slices.ZCoinTV.count}:${slices.ScottFDX.offset}:${slices.ScottFDX.count}`;
  const now = Date.now();
  const nextSyncMs = getNextDailySyncMs(now);
  const dailyCutoffMs = getLatestDailySyncCutoffMs(now);
  const cached = feedSliceCache.get(cacheKey);
  if (cached) {
    const requestedActiveChannelsHaveZero = TRACKED_LIVE_CHANNELS.some((ch) => {
      if (slices[ch.key].count === 0) return false;
      const summary = cached.data.channels.find((c) => c.key === ch.key);
      return !summary || summary.liveCount === 0;
    });
    const isFreshForToday = cached.createdAt >= dailyCutoffMs && cached.expiresAt > now;
    const withinCooldown = !requestedActiveChannelsHaveZero && now - cached.createdAt < FORCE_REFRESH_COOLDOWN_MS;
    if (!options.forceRefresh && isFreshForToday || options.forceRefresh && withinCooldown) {
      return cached.data;
    }
  }
  if (options.forceRefresh) {
    feedSliceCache.clear();
  }
  const warnings = [];
  let allItems = [];
  const channelHasMore = /* @__PURE__ */ new Map();
  let source = apiKey ? "youtube-api" : "youtube-streams-fallback";
  if (apiKey) {
    try {
      const channelResults = await Promise.all(
        TRACKED_LIVE_CHANNELS.map(async (ch) => {
          const res = await fetchChannelLivesViaApi(
            ch,
            apiKey,
            slices[ch.key].offset,
            slices[ch.key].count
          );
          return { key: ch.key, ...res };
        })
      );
      for (const res of channelResults) {
        allItems.push(...res.items);
        channelHasMore.set(res.key, res.hasMore);
        if (res.warning) warnings.push(res.warning);
      }
      const totalRequested = slices.ZCoinTV.count + slices.ScottFDX.count;
      if (allItems.length === 0 && totalRequested > 0) {
        source = "youtube-streams-fallback";
        const fb = await Promise.all(
          TRACKED_LIVE_CHANNELS.map(async (ch) => {
            const res = await fetchChannelLivesFallback(
              ch,
              slices[ch.key].offset,
              slices[ch.key].count
            );
            return { key: ch.key, ...res };
          })
        );
        for (const res of fb) {
          allItems.push(...res.items);
          channelHasMore.set(res.key, res.hasMore);
        }
      }
    } catch (error) {
      warnings.push(
        error instanceof Error ? error.message : "Error consultando YouTube Data API v3."
      );
      source = "youtube-streams-fallback";
      const fb = await Promise.all(
        TRACKED_LIVE_CHANNELS.map(async (ch) => {
          const res = await fetchChannelLivesFallback(
            ch,
            slices[ch.key].offset,
            slices[ch.key].count
          );
          return { key: ch.key, ...res };
        })
      );
      allItems = [];
      for (const res of fb) {
        allItems.push(...res.items);
        channelHasMore.set(res.key, res.hasMore);
      }
    }
  } else {
    const fb = await Promise.all(
      TRACKED_LIVE_CHANNELS.map(async (ch) => {
        const res = await fetchChannelLivesFallback(
          ch,
          slices[ch.key].offset,
          slices[ch.key].count
        );
        return { key: ch.key, ...res };
      })
    );
    for (const res of fb) {
      allItems.push(...res.items);
      channelHasMore.set(res.key, res.hasMore);
    }
  }
  const sortedItems = sortLiveItems(allItems);
  const channels = TRACKED_LIVE_CHANNELS.map((ch) => {
    const chItems = sortedItems.filter((item) => item.channelKey === ch.key);
    return {
      key: ch.key,
      name: ch.name,
      handle: ch.handle,
      channelId: ch.channelId,
      liveCount: chItems.length,
      hasActiveLive: chItems.some((item) => item.status === "live"),
      hasMore: channelHasMore.get(ch.key) ?? false
    };
  });
  const payload = {
    items: sortedItems,
    fetchedAt: new Date(now).toISOString(),
    nextSyncAt: new Date(nextSyncMs).toISOString(),
    source,
    hasApiKey: Boolean(apiKey),
    cacheTtlSeconds: getSecondsUntilNextDailySync(now),
    hasMore: channels.some((ch) => ch.hasMore),
    maxPerChannel: MAX_LIVES_PER_CHANNEL,
    channels,
    ...warnings.length > 0 ? { warnings } : {}
  };
  const hasMissingRequestedChannel = TRACKED_LIVE_CHANNELS.some((ch) => {
    if (slices[ch.key].count === 0) return false;
    const chSummary = channels.find((c) => c.key === ch.key);
    return !chSummary || chSummary.liveCount === 0;
  });
  if (feedSliceCache.size >= 24) {
    const oldestKey = feedSliceCache.keys().next().value;
    if (oldestKey) feedSliceCache.delete(oldestKey);
  }
  feedSliceCache.set(cacheKey, {
    data: payload,
    createdAt: now,
    expiresAt: hasMissingRequestedChannel ? now + 30 * 1e3 : nextSyncMs
  });
  return payload;
}

// src/api/lives.ts
function parseIntParam(value) {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== "string" || raw.trim() === "") return void 0;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : void 0;
}
function sendResponse(res, status, body, headers) {
  if (headers && typeof res.setHeader === "function") {
    for (const [key, value] of Object.entries(headers)) {
      res.setHeader(key, value);
    }
  }
  if (typeof res.setHeader === "function") {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Access-Control-Allow-Origin", "*");
  }
  if (typeof res.status === "function") {
    res.status(status);
  } else {
    res.statusCode = status;
  }
  if (typeof res.json === "function") {
    return res.json(body);
  }
  if (typeof res.end === "function") {
    return res.end(JSON.stringify(body));
  }
}
async function handler(req, res) {
  if (req.method === "OPTIONS") {
    return sendResponse(res, 204, {}, {
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Cache-Control"
    });
  }
  if (req.method && req.method !== "GET" && req.method !== "HEAD") {
    return sendResponse(res, 405, { error: "M\xE9todo no permitido" }, { Allow: "GET, HEAD" });
  }
  try {
    let queryParams = {};
    if (req.query && typeof req.query === "object") {
      queryParams = req.query;
    } else if (req.url) {
      try {
        const urlObj = new URL(req.url, "http://localhost");
        for (const [key, value] of urlObj.searchParams.entries()) {
          queryParams[key] = value;
        }
      } catch {
      }
    }
    const refreshParam = queryParams.refresh;
    const forceRefresh = refreshParam === "1" || refreshParam === "true" || Array.isArray(refreshParam) && refreshParam[0] === "1";
    const zcoinOffset = parseIntParam(queryParams.zcoinOffset);
    const zcoinCount = parseIntParam(queryParams.zcoinCount);
    const scottOffset = parseIntParam(queryParams.scottOffset);
    const scottCount = parseIntParam(queryParams.scottCount);
    const hasExplicitSlices = zcoinOffset !== void 0 || zcoinCount !== void 0 || scottOffset !== void 0 || scottCount !== void 0;
    const apiKey = process.env.YOUTUBE_API_KEY;
    const data = await fetchLivesFeed({
      apiKey,
      forceRefresh,
      maxPerChannel: 10,
      ...hasExplicitSlices ? {
        channelSlices: {
          ZCoinTV: { offset: zcoinOffset ?? 0, count: zcoinCount ?? 10 },
          ScottFDX: { offset: scottOffset ?? 0, count: scottCount ?? 10 }
        }
      } : {}
    });
    const headers = {};
    if (forceRefresh) {
      headers["Cache-Control"] = "no-store";
    } else {
      const sMaxAge = data.cacheTtlSeconds || getSecondsUntilNextDailySync();
      headers["Cache-Control"] = `public, s-maxage=${sMaxAge}, stale-while-revalidate=300`;
    }
    return sendResponse(res, 200, data, headers);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return sendResponse(res, 500, {
      error: "Error interno en Vercel Function",
      details: msg
    });
  }
}
export {
  handler as default
};
