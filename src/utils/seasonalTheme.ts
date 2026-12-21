export type SeasonalTheme = 'christmas' | 'newyear' | 'none';

/**
 * Determines the active seasonal theme automatically for any year:
 * - Dec 20 through Dec 29 (inclusive): 'christmas'
 * - Dec 30 through Jan 2 of the following year (inclusive): 'newyear'
 * - All other dates: 'none'
 */
export function getSeasonalThemeForDate(date: Date = new Date()): SeasonalTheme {
  const month = date.getMonth(); // 0 = Jan, 11 = Dec
  const day = date.getDate();

  if (month === 11 && day >= 20 && day <= 29) {
    return 'christmas';
  }

  if ((month === 11 && day >= 30) || (month === 0 && day <= 2)) {
    return 'newyear';
  }

  return 'none';
}

export function getSeasonalThemeLabel(theme: SeasonalTheme): string {
  switch (theme) {
    case 'christmas':
      return 'Navidad';
    case 'newyear':
      return 'Año Nuevo';
    default:
      return 'Estándar';
  }
}

/**
 * Returns the real current calendar year dynamically (e.g. 2026 -> 2027 on Jan 1).
 */
export function getDisplayYear(date: Date = new Date()): number {
  return date.getFullYear();
}

export interface SeasonalMeta {
  season: SeasonalTheme;
  year: number;
  celebrationYear: number;
  title: string;
  description: string;
  themeColor: string;
  imagePath: string;
  siteName: string;
}

/**
 * Generates seasonal SEO/OpenGraph metadata (Discord, WhatsApp, X, Telegram, browser tab).
 */
export function getSeasonalMeta(date: Date = new Date()): SeasonalMeta {
  const season = getSeasonalThemeForDate(date);
  const year = getDisplayYear(date);
  const month = date.getMonth();
  const celebrationYear = season === 'newyear' && month === 11 ? year + 1 : year;
  const siteName = 'ZS Trading Academy';

  if (season === 'christmas') {
    return {
      season,
      year,
      celebrationYear,
      title: `ZS Trading Academy — Videoteca Navidad ${year}`,
      description: `Edición especial de Navidad ${year}. Explora clases de trading e inversión organizadas por categorías, niveles, directos y roadmap de estudio.`,
      themeColor: '#dc2626',
      imagePath: '/og/christmas.jpg',
      siteName,
    };
  }

  if (season === 'newyear') {
    return {
      season,
      year,
      celebrationYear,
      title: `ZS Trading Academy — Videoteca Año Nuevo ${celebrationYear}`,
      description: `¡Feliz Año Nuevo ${celebrationYear}! Explora clases de trading e inversión organizadas por categorías, niveles, directos y roadmap de estudio.`,
      themeColor: '#facc15',
      imagePath: '/og/newyear.jpg',
      siteName,
    };
  }

  return {
    season,
    year,
    celebrationYear,
    title: `ZS Trading Academy — Videoteca ${year}`,
    description:
      'Catálogo interactivo de videos educativos sobre trading e inversión organizados por categorías, niveles y roadmap de estudio.',
    themeColor: '#18181b',
    imagePath: '/og/standard.jpg',
    siteName,
  };
}
