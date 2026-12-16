/**
 * Returns a YYYY-MM-DD key in the user's local timezone (avoids UTC midnight drift).
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns a human-readable relative label for a YYYY-MM-DD local date key.
 */
export function formatRelativeDateKey(dateKey: string, now: Date = new Date()): string {
  const todayKey = getLocalDateKey(now);
  if (dateKey === todayKey) return 'Today';

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (dateKey === getLocalDateKey(yesterday)) return 'Yesterday';

  const parts = dateKey.split('-').map(Number);
  if (parts.length === 3 && !parts.some(Number.isNaN)) {
    const target = new Date(parts[0], parts[1] - 1, parts[2]);
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.round((todayStart.getTime() - target.getTime()) / (24 * 60 * 60 * 1000));
    if (diffDays > 1 && diffDays <= 30) {
      return `${diffDays} days ago`;
    }
    return target.toLocaleDateString();
  }

  return dateKey;
}
