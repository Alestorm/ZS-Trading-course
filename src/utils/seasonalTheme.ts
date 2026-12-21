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
