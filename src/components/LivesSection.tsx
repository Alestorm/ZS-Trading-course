import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  ListChecks,
  Radio,
  RefreshCw,
  Search,
  SearchX,
  Users,
  X,
} from 'lucide-react';
import { LiveChannelId, LiveStreamItem, LivesApiResponse } from '../types/video';
import { normalizeSearchText } from '../utils/filterVideos';
import { formatViewCount } from '../utils/youtube';

interface LivesSectionProps {
  data: LivesApiResponse | null;
  isLoading: boolean;
  isRefreshing: boolean;
  isLoadingMore: boolean;
  error: string | null;
  onRefresh: () => void;
  onLoadMore: (channelFilter: 'all' | LiveChannelId) => void;
}

const TOPIC_CANDIDATES: { label: string; terms: string[] }[] = [
  { label: 'Bitcoin', terms: ['bitcoin', 'btc'] },
  { label: 'SP500', terms: ['sp500', 's&p', 'spy'] },
  { label: 'Nasdaq', terms: ['nasdaq', 'qqq'] },
  { label: 'DXY', terms: ['dxy', 'dolar'] },
  { label: 'Oro', terms: ['oro', 'gold', 'xau'] },
  { label: 'Euro', terms: ['euro', 'eur'] },
  { label: 'Wall Street', terms: ['wall street', 'apertura'] },
  { label: 'NVIDIA', terms: ['nvidia', 'nvda'] },
  { label: 'FED', terms: ['fed', 'tipos', 'inflacion'] },
  { label: 'Altcoins', terms: ['altcoin', 'eth', 'ethereum', 'solana'] },
];

function isSafeYouTubeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'www.youtube.com' ||
      host === 'youtube.com' ||
      host === 'youtu.be' ||
      host.endsWith('.ytimg.com')
    );
  } catch {
    return false;
  }
}

function formatPublishedDate(iso: string): string {
  if (!iso) return 'Reciente';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return 'Reciente';
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(parsed));
}

function formatSyncTime(iso: string): string {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return '';
  return new Intl.DateTimeFormat('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(parsed));
}

export const LivesSection: React.FC<LivesSectionProps> = ({
  data,
  isLoading,
  isRefreshing,
  isLoadingMore,
  error,
  onRefresh,
  onLoadMore,
}) => {
  const [selectedChannel, setSelectedChannel] = useState<'all' | LiveChannelId>('all');
  const [onlyWithTimestamps, setOnlyWithTimestamps] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedVideos, setExpandedVideos] = useState<Set<string>>(() => new Set());

  const items = data?.items ?? [];

  const activeLiveItems = useMemo(
    () => items.filter((item) => item.status === 'live'),
    [items]
  );

  const availableTopics = useMemo(() => {
    const allTimestampCorpus = items
      .flatMap((item) => [item.title, ...item.timestamps.map((t) => t.title)])
      .map((t) => normalizeSearchText(t))
      .join(' ');

    return TOPIC_CANDIDATES.filter((topic) =>
      topic.terms.some((term) => allTimestampCorpus.includes(term))
    ).slice(0, 8);
  }, [items]);

  const queryTokens = useMemo(() => {
    const normalized = normalizeSearchText(searchQuery);
    return normalized ? normalized.split(/\s+/).filter(Boolean) : [];
  }, [searchQuery]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (selectedChannel !== 'all' && item.channelKey !== selectedChannel) {
        return false;
      }
      if (onlyWithTimestamps && item.timestamps.length === 0) {
        return false;
      }
      if (queryTokens.length > 0) {
        const corpus = normalizeSearchText(
          [item.title, item.channelName, ...item.timestamps.map((t) => t.title)].join(' ')
        );
        return queryTokens.every((token) => corpus.includes(token));
      }
      return true;
    });
  }, [items, selectedChannel, onlyWithTimestamps, queryTokens]);

  const videosWithTimestampsCount = useMemo(
    () => items.filter((item) => item.timestamps.length > 0).length,
    [items]
  );

  const canLoadMoreForFilter = useMemo(() => {
    if (!data) return false;
    if (selectedChannel === 'all') return Boolean(data.hasMore);
    return Boolean(data.channels.find((c) => c.key === selectedChannel)?.hasMore);
  }, [data, selectedChannel]);

  const toggleExpand = (videoId: string) => {
    setExpandedVideos((prev) => {
      const next = new Set(prev);
      if (next.has(videoId)) {
        next.delete(videoId);
      } else {
        next.add(videoId);
      }
      return next;
    });
  };

  if (isLoading && !data) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Escaneando directos de YouTube">
        <div className="h-24 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-72 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 dark:border-red-900/50 bg-white dark:bg-zinc-900/40 px-6 py-14 text-center">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="font-display text-base font-bold text-zinc-950 dark:text-white">
          No se pudieron cargar los directos
        </h2>
        <p className="mt-1 max-w-md text-sm text-zinc-600 dark:text-zinc-400">{error}</p>
        <button
          type="button"
          onClick={onRefresh}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors cursor-pointer"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Reintentar escaneo</span>
        </button>
      </div>
    );
  }

  return (
    <section aria-label="Lives y Timestamps de YouTube" data-testid="lives-section" className="space-y-6">
      {/* Active Live Highlight Banner */}
      {activeLiveItems.length > 0 && (
        <div className="space-y-3" data-testid="active-live-banner">
          {activeLiveItems.map((live) => {
            const safeUrl = isSafeYouTubeHttpUrl(live.url) ? live.url : 'https://www.youtube.com/';
            const safeThumb = isSafeYouTubeHttpUrl(live.thumbnailUrl) ? live.thumbnailUrl : '';
            return (
              <div
                key={`live-now-${live.videoId}`}
                className="rounded-xl border border-red-500/40 bg-red-500/[0.06] dark:bg-red-950/25 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                {safeThumb && (
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative block aspect-video w-full sm:w-52 shrink-0 overflow-hidden rounded-lg border border-red-500/30 bg-zinc-900"
                  >
                    <img
                      src={safeThumb}
                      alt={live.title}
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1.5 rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">
                      <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                      <span>En vivo</span>
                    </span>
                  </a>
                )}

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                      <Radio className="h-3 w-3 animate-pulse" aria-hidden="true" />
                      <span>TRANSMITIENDO AHORA</span>
                    </span>
                    <span className="font-semibold text-zinc-900 dark:text-white">
                      {live.channelName} ({live.channelHandle})
                    </span>
                    {live.concurrentViewers !== null && live.concurrentViewers > 0 && (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-600 dark:text-zinc-300 tabular-nums">
                        <Users className="h-3 w-3" aria-hidden="true" />
                        <span>{live.concurrentViewers.toLocaleString('es-ES')} viendo</span>
                      </span>
                    )}
                  </div>

                  <h2 className="font-display text-base sm:text-lg font-bold text-zinc-950 dark:text-white leading-snug">
                    {live.title}
                  </h2>

                  <div className="pt-1">
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 transition-colors"
                    >
                      <span>Ver directo en YouTube</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Search Bar across ALL timestamps + titles */}
      <div className="space-y-3">
        <div className="relative w-full">
          <label htmlFor="lives-timestamp-search" className="sr-only">
            Buscar tema, activo o timestamp dentro de los directos
          </label>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400"
            aria-hidden="true"
          />
          <input
            id="lives-timestamp-search"
            type="text"
            role="searchbox"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && searchQuery) {
                setSearchQuery('');
              }
            }}
            placeholder="Buscar activo o tema en los timestamps de todos los lives (ej: Bitcoin, DXY, SP500, Oro)..."
            className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-3.5 pl-12 pr-12 text-sm sm:text-base text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 shadow-xs focus:border-zinc-400 dark:focus:border-zinc-600 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 dark:focus:ring-white/10 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpiar búsqueda de timestamps"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Quick Topic Shortcuts extracted from real timestamps */}
        {availableTopics.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Temas detectados en timestamps">
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mr-1">
              Temas rápidos:
            </span>
            {availableTopics.map((topic) => {
              const active = normalizeSearchText(searchQuery) === normalizeSearchText(topic.label);
              return (
                <button
                  key={topic.label}
                  type="button"
                  onClick={() => setSearchQuery(active ? '' : topic.label)}
                  aria-pressed={active}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950 font-semibold'
                      : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700'
                  }`}
                >
                  {topic.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Filter Bar + Refresh Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filtrar por canal"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 p-1 border border-zinc-200/80 dark:border-zinc-800"
          >
            <button
              type="button"
              onClick={() => setSelectedChannel('all')}
              aria-pressed={selectedChannel === 'all'}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                selectedChannel === 'all'
                  ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white font-semibold'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'
              }`}
            >
              Todos ({items.length})
            </button>
            {(data?.channels ?? []).map((ch) => {
              const active = selectedChannel === ch.key;
              return (
                <button
                  key={ch.key}
                  type="button"
                  onClick={() => setSelectedChannel(active ? 'all' : ch.key)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white font-semibold'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'
                  }`}
                >
                  {ch.hasActiveLive && (
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" aria-hidden="true" />
                  )}
                  <span>{ch.name}</span>
                  <span className="font-mono text-[11px] opacity-75 tabular-nums">{ch.liveCount}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setOnlyWithTimestamps((prev) => !prev)}
            aria-pressed={onlyWithTimestamps}
            data-testid="filter-only-timestamps"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              onlyWithTimestamps
                ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950 font-semibold'
                : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Solo con timestamps ({videosWithTimestampsCount})</span>
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
          {data?.fetchedAt && (
            <span
              className="hidden sm:inline font-mono text-[11px]"
              title="Escaneo automático diario a las 14:05 GMT-4 (13:05 Nueva York invierno)"
            >
              Escaneo diario · {formatSyncTime(data.fetchedAt)}
            </span>
          )}
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            data-testid="refresh-lives-button"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isRefreshing ? 'Escaneando...' : 'Actualizar'}</span>
          </button>
        </div>
      </div>

      {/* Live Stream Cards */}
      {filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 px-6 py-14 text-center">
          <SearchX className="h-8 w-8 text-zinc-400 mb-3" aria-hidden="true" />
          <h2 className="font-display text-base font-bold text-zinc-950 dark:text-white">
            No se encontraron directos con esos filtros
          </h2>
          <p className="mt-1 max-w-md text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
            Prueba quitando la búsqueda o el filtro de solo timestamps para ver todos los lives recientes.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedChannel('all');
              setOnlyWithTimestamps(false);
              setSearchQuery('');
            }}
            className="mt-4 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 cursor-pointer"
          >
            Restablecer vista de Lives
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5" data-testid="lives-grid">
          {filteredItems.map((item: LiveStreamItem) => {
            const safeUrl = isSafeYouTubeHttpUrl(item.url) ? item.url : 'https://www.youtube.com/';
            const safeThumb = isSafeYouTubeHttpUrl(item.thumbnailUrl) ? item.thumbnailUrl : '';
            const matchingTimestamps =
              queryTokens.length > 0
                ? item.timestamps.filter((ts) => {
                    const norm = normalizeSearchText(ts.title);
                    return queryTokens.every((token) => norm.includes(token));
                  })
                : item.timestamps;

            const timestampsToDisplay =
              queryTokens.length > 0 && matchingTimestamps.length > 0
                ? matchingTimestamps
                : item.timestamps;

            const isExpanded = expandedVideos.has(item.videoId) || queryTokens.length > 0;
            const visibleTimestamps = isExpanded
              ? timestampsToDisplay
              : timestampsToDisplay.slice(0, 6);
            const hasHiddenTimestamps = !isExpanded && timestampsToDisplay.length > 6;

            return (
              <article
                key={item.videoId}
                data-testid={`live-card-${item.videoId}`}
                className={`rounded-xl border bg-white dark:bg-zinc-900/40 p-4 flex flex-col justify-between gap-4 ${
                  item.status === 'live'
                    ? 'border-red-500/45'
                    : 'border-zinc-200 dark:border-zinc-800'
                }`}
              >
                <div className="space-y-3.5">
                  {/* Top thumbnail + metadata */}
                  <div className="flex flex-col sm:flex-row gap-3.5">
                    {safeThumb && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Ver directo "${item.title}" en YouTube`}
                        className="relative block aspect-video w-full sm:w-44 shrink-0 overflow-hidden rounded-lg border border-zinc-200/70 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900"
                      >
                        <img
                          src={safeThumb}
                          alt={`Miniatura de ${item.title}`}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover hover:scale-[1.02] transition-transform duration-200"
                        />
                        {item.status === 'live' ? (
                          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-md bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white uppercase">
                            <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                            <span>En vivo</span>
                          </span>
                        ) : (
                          item.durationLabel && (
                            <span className="absolute bottom-1.5 right-1.5 rounded-md bg-zinc-950/85 px-1.5 py-0.5 font-mono text-[11px] font-medium text-white tabular-nums">
                              {item.durationLabel}
                            </span>
                          )
                        )}
                      </a>
                    )}

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {item.channelHandle}
                        </span>
                        {item.publishedAt && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3 w-3" aria-hidden="true" />
                              <span>{formatPublishedDate(item.publishedAt)}</span>
                            </span>
                          </>
                        )}
                        {item.viewCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatViewCount(item.viewCount)}
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="font-display text-sm sm:text-base font-bold text-zinc-950 dark:text-white leading-snug">
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:underline"
                        >
                          {item.title}
                        </a>
                      </h3>

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        {item.timestamps.length > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            <span>
                              {item.timestamps.length}{' '}
                              {item.timestamps.length === 1 ? 'timestamp' : 'timestamps'}
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                            {item.status === 'live'
                              ? 'Directo en curso · capítulos al finalizar'
                              : 'Sin capítulos publicados aún'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Clickable Timestamps List */}
                  {timestampsToDisplay.length > 0 && (
                    <div className="border-t border-zinc-200 dark:border-zinc-800 pt-3 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                        <span>Capítulos del directo (abre en pestaña nueva)</span>
                        {queryTokens.length > 0 && matchingTimestamps.length > 0 && (
                          <span className="font-mono text-emerald-600 dark:text-emerald-400">
                            {matchingTimestamps.length}{' '}
                            {matchingTimestamps.length === 1 ? 'coincidencia' : 'coincidencias'}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {visibleTimestamps.map((ts) => {
                          const safeTsUrl = isSafeYouTubeHttpUrl(ts.url) ? ts.url : safeUrl;
                          return (
                            <a
                              key={`${item.videoId}-${ts.seconds}`}
                              href={safeTsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              data-testid={`timestamp-link-${item.videoId}-${ts.seconds}`}
                              title={`Ir a ${ts.timeLabel} — ${ts.title}`}
                              className="group flex items-center justify-between gap-2 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/70 px-2.5 py-1.5 text-xs hover:border-zinc-400 dark:hover:border-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <span className="font-mono text-[11px] font-semibold text-red-600 dark:text-red-400 tabular-nums shrink-0">
                                  {ts.timeLabel}
                                </span>
                                <span className="truncate text-zinc-800 dark:text-zinc-200">
                                  {ts.title}
                                </span>
                              </span>
                              <ExternalLink
                                className="h-3 w-3 shrink-0 text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white"
                                aria-hidden="true"
                              />
                            </a>
                          );
                        })}
                      </div>

                      {timestampsToDisplay.length > 6 && queryTokens.length === 0 && (
                        <button
                          type="button"
                          onClick={() => toggleExpand(item.videoId)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:underline cursor-pointer pt-0.5"
                        >
                          <span>
                            {hasHiddenTimestamps
                              ? `Ver los ${timestampsToDisplay.length} timestamps`
                              : 'Mostrar menos'}
                          </span>
                          {hasHiddenTimestamps ? (
                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Footer CTA */}
                <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {item.channelName}
                  </span>
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      item.status === 'live'
                        ? 'bg-red-600 text-white hover:bg-red-700'
                        : 'bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200'
                    }`}
                  >
                    <span>{item.status === 'live' ? 'Ir al directo' : 'Ver live completo'}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Load 10 Older Lives Footer */}
      {items.length > 0 && (
        <div className="flex flex-col items-center justify-center gap-2 pt-2">
          {canLoadMoreForFilter ? (
            <button
              type="button"
              onClick={() => onLoadMore(selectedChannel)}
              disabled={isLoadingMore}
              data-testid="load-more-lives-button"
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-5 py-2.5 text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isLoadingMore ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Cargando 10 lives más antiguos...</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  <span>Cargar 10 lives más antiguos</span>
                </>
              )}
            </button>
          ) : (
            <p className="text-xs text-zinc-500 dark:text-zinc-400" data-testid="lives-history-limit-note">
              Historial reciente completo ({items.length} directos cargados)
            </p>
          )}
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            {items.length} {items.length === 1 ? 'directo cargado' : 'directos cargados'} ·
            Actualización automática diaria a las 2:05 PM GMT-4 (1:05 PM NY invierno)
          </p>
        </div>
      )}
    </section>
  );
};
