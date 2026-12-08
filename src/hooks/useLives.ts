import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LiveChannelId, LiveStatus, LiveStreamItem, LivesApiResponse } from '../types/video';

const DAILY_BATCH_INCREMENT = 10;

function sortMergedItems(items: LiveStreamItem[]): LiveStreamItem[] {
  const statusWeight: Record<LiveStatus, number> = {
    live: 0,
    upcoming: 1,
    ended: 2,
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

export function useLives() {
  const [data, setData] = useState<LivesApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const dailyTimerRef = useRef<number | null>(null);

  const loadLives = useCallback(async (forceRefresh: boolean = false, signal?: AbortSignal) => {
    if (forceRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading((prev) => (data === null ? true : prev));
    }
    setError(null);

    try {
      const endpoint = forceRefresh ? '/api/lives?refresh=1' : '/api/lives';
      const response = await fetch(endpoint, { signal });
      if (!response.ok) {
        throw new Error(`No se pudieron cargar los directos (${response.status})`);
      }
      const json = (await response.json()) as LivesApiResponse;
      setData(json);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudieron consultar los directos en este momento.'
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [data]);

  useEffect(() => {
    const controller = new AbortController();
    void loadLives(false, controller.signal);
    return () => {
      controller.abort();
    };
    // Initial mount load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Schedule automatic scan strictly once per day at 18:05 UTC (2:05 PM GMT-4 / 1:05 PM NY EST)
  useEffect(() => {
    if (!data?.nextSyncAt) return;
    const nextMs = Date.parse(data.nextSyncAt);
    if (Number.isNaN(nextMs)) return;

    const delayMs = Math.max(5000, Math.min(24 * 60 * 60 * 1000 + 5000, nextMs - Date.now() + 2000));
    dailyTimerRef.current = window.setTimeout(() => {
      void loadLives(false);
    }, delayMs);

    return () => {
      if (dailyTimerRef.current !== null) {
        window.clearTimeout(dailyTimerRef.current);
        dailyTimerRef.current = null;
      }
    };
  }, [data?.nextSyncAt, loadLives]);

  const loadMoreOlder = useCallback(
    async (channelFilter: 'all' | LiveChannelId = 'all') => {
      if (!data || isLoadingMore) return;

      const zChannel = data.channels.find((c) => c.key === 'ZCoinTV');
      const sChannel = data.channels.find((c) => c.key === 'ScottFDX');
      const zLen = data.items.filter((i) => i.channelKey === 'ZCoinTV').length;
      const sLen = data.items.filter((i) => i.channelKey === 'ScottFDX').length;
      const zCanLoad = Boolean(zChannel?.hasMore);
      const sCanLoad = Boolean(sChannel?.hasMore);

      let zcoinCount = 0;
      let scottCount = 0;

      if (channelFilter === 'ZCoinTV') {
        if (!zCanLoad) return;
        zcoinCount = DAILY_BATCH_INCREMENT;
      } else if (channelFilter === 'ScottFDX') {
        if (!sCanLoad) return;
        scottCount = DAILY_BATCH_INCREMENT;
      } else {
        if (zCanLoad && sCanLoad) {
          zcoinCount = Math.floor(DAILY_BATCH_INCREMENT / 2);
          scottCount = DAILY_BATCH_INCREMENT - zcoinCount;
        } else if (zCanLoad) {
          zcoinCount = DAILY_BATCH_INCREMENT;
        } else if (sCanLoad) {
          scottCount = DAILY_BATCH_INCREMENT;
        } else {
          return;
        }
      }

      setIsLoadingMore(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          zcoinOffset: String(zLen),
          zcoinCount: String(zcoinCount),
          scottOffset: String(sLen),
          scottCount: String(scottCount),
        });
        const response = await fetch(`/api/lives?${params.toString()}`);
        if (!response.ok) {
          throw new Error(`No se pudieron cargar más directos (${response.status})`);
        }
        const nextSlice = (await response.json()) as LivesApiResponse;

        setData((prev) => {
          if (!prev) return nextSlice;
          const byId = new Map<string, LiveStreamItem>();
          for (const item of prev.items) byId.set(item.videoId, item);
          for (const item of nextSlice.items) byId.set(item.videoId, item);

          const mergedItems = sortMergedItems(Array.from(byId.values()));
          const mergedChannels = prev.channels.map((ch) => {
            const requested = ch.key === 'ZCoinTV' ? zcoinCount : scottCount;
            const nextCh = nextSlice.channels.find((c) => c.key === ch.key);
            const chItems = mergedItems.filter((item) => item.channelKey === ch.key);
            return {
              ...ch,
              liveCount: chItems.length,
              hasActiveLive: chItems.some((item) => item.status === 'live'),
              hasMore: requested > 0 ? Boolean(nextCh?.hasMore) : ch.hasMore,
            };
          });

          return {
            ...prev,
            items: mergedItems,
            channels: mergedChannels,
            hasMore: mergedChannels.some((c) => c.hasMore),
            fetchedAt: nextSlice.fetchedAt,
            nextSyncAt: nextSlice.nextSyncAt,
          };
        });
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : 'No se pudieron cargar los directos más antiguos.'
        );
      } finally {
        setIsLoadingMore(false);
      }
    },
    [data, isLoadingMore]
  );

  const hasActiveLive = useMemo(
    () => Boolean(data?.items.some((item) => item.status === 'live')),
    [data]
  );

  const refreshNow = useCallback(() => {
    void loadLives(true);
  }, [loadLives]);

  return {
    livesData: data,
    isLoading,
    isRefreshing,
    isLoadingMore,
    error,
    hasActiveLive,
    refreshNow,
    loadMoreOlder,
  };
}
