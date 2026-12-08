export interface Level {
  IdLevel: number;
  Name: string;
}

export interface Category {
  IdCategory: number;
  Name: string;
}

export interface Video {
  IdVideo: number;
  Title: string;
  Url: string;
  Description: string;
  Duration: number;
  Channel: string;
  Viewed: number;
  IdLevel: number;
  IdCategory: number;
  SearchKeywords?: string[];
}

export interface CatalogDataset {
  Levels?: Level[];
  Categories: Category[];
  Videos: Video[];
}

export interface EnrichedVideo extends Video {
  youtubeId: string | null;
  categoryName: string;
  levelLabel: string;
}

export interface CategoryProgress {
  categoryId: number;
  watched: number;
  total: number;
  percent: number;
}

export type AppSection = 'catalog' | 'roadmap' | 'lives';

export type LiveChannelId = 'ZCoinTV' | 'ScottFDX';

export type LiveStatus = 'live' | 'upcoming' | 'ended';

export interface LiveTimestamp {
  timeLabel: string;
  seconds: number;
  title: string;
  url: string;
}

export interface LiveStreamItem {
  videoId: string;
  channelKey: LiveChannelId;
  channelName: string;
  channelHandle: string;
  title: string;
  url: string;
  thumbnailUrl: string;
  status: LiveStatus;
  publishedAt: string;
  actualStartTime: string | null;
  actualEndTime: string | null;
  scheduledStartTime: string | null;
  durationSeconds: number;
  durationLabel: string;
  viewCount: number;
  concurrentViewers: number | null;
  timestamps: LiveTimestamp[];
  timestampsSource: 'chapters' | 'description' | 'none';
}

export interface LivesChannelSummary {
  key: LiveChannelId;
  name: string;
  handle: string;
  channelId: string;
  liveCount: number;
  hasActiveLive: boolean;
  hasMore: boolean;
}

export interface LivesApiResponse {
  items: LiveStreamItem[];
  fetchedAt: string;
  nextSyncAt: string;
  source: 'youtube-api' | 'youtube-streams-fallback';
  hasApiKey: boolean;
  cacheTtlSeconds: number;
  hasMore: boolean;
  maxPerChannel: number;
  channels: LivesChannelSummary[];
  warnings?: string[];
}

export type ThemeMode = 'dark' | 'light';

export type SortOption = 'order' | 'views-desc' | 'duration-asc' | 'duration-desc' | 'title-asc';

export type WatchedFilter = 'all' | 'watched' | 'unwatched' | 'favorites';

export interface WatchHistoryEntry {
  videoId: number;
  watchedAt: number;
}

export interface RoadmapState {
  started: boolean;
  startedAt: number | null;
  completedIds: number[];
}

export interface RoadmapStage {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  levelSummary: string;
  videos: EnrichedVideo[];
}

export interface StudyBackupPayload {
  version: 1;
  exportedAt: string;
  theme: ThemeMode;
  favorites: number[];
  history: WatchHistoryEntry[];
  roadmap?: RoadmapState;
}
