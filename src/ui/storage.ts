const KEY = 'shotcaller.leaderboard.v1';
const CROWD_KEY = 'shotcaller.crowd.v1';

export interface LeaderboardEntry {
  initials: string;
  score: number;
  title: string;
  win: boolean;
  daily: boolean;
  date: string;
}

export interface CrowdStats {
  A: number;
  B: number;
  total: number;
}

export function localDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isLeaderboardEntry(value: unknown): value is LeaderboardEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<LeaderboardEntry>;
  return (
    typeof entry.initials === 'string' &&
    /^[A-Z0-9_]{3}$/.test(entry.initials) &&
    typeof entry.score === 'number' &&
    Number.isFinite(entry.score) &&
    entry.score >= 0 &&
    typeof entry.title === 'string' &&
    entry.title.length > 0 &&
    typeof entry.win === 'boolean' &&
    typeof entry.daily === 'boolean' &&
    typeof entry.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(entry.date)
  );
}

export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isLeaderboardEntry) : [];
  } catch {
    return [];
  }
}

export function saveEntry(entry: LeaderboardEntry): LeaderboardEntry[] {
  if (!isLeaderboardEntry(entry)) return loadLeaderboard();
  const all = [...loadLeaderboard(), entry].sort((a, b) => b.score - a.score).slice(0, 50);
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* storage unavailable (private mode): the game still works without a persistent ranking */
  }
  return all;
}

export function leaderboardFor(
  kind: 'daily' | 'free' | 'all-time',
  date = localDateKey(),
): LeaderboardEntry[] {
  return loadLeaderboard()
    .filter((entry) =>
      kind === 'daily' ? entry.daily && entry.date === date : kind === 'free' ? !entry.daily : true,
    )
    .sort((a, b) => b.score - a.score)
    .slice(0, 50);
}

function loadCrowdCounts(): Record<string, { A: number; B: number }> {
  try {
    const raw = localStorage.getItem(CROWD_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const counts: Record<string, { A: number; B: number }> = {};
    for (const [id, value] of Object.entries(parsed)) {
      if (
        value &&
        typeof value === 'object' &&
        Number.isSafeInteger((value as { A?: unknown }).A) &&
        Number.isSafeInteger((value as { B?: unknown }).B) &&
        (value as { A: number }).A >= 0 &&
        (value as { B: number }).B >= 0
      ) {
        counts[id] = { A: (value as { A: number }).A, B: (value as { B: number }).B };
      }
    }
    return counts;
  } catch {
    return {};
  }
}

export function getCrowdStats(templateId: string): CrowdStats {
  const counts = loadCrowdCounts()[templateId] ?? { A: 0, B: 0 };
  return { ...counts, total: counts.A + counts.B };
}

export function recordCrowdPick(templateId: string, optionId: 'A' | 'B'): CrowdStats {
  const counts = loadCrowdCounts();
  const current = counts[templateId] ?? { A: 0, B: 0 };
  counts[templateId] = { ...current, [optionId]: current[optionId] + 1 };
  try {
    localStorage.setItem(CROWD_KEY, JSON.stringify(counts));
  } catch {
    /* storage unavailable (private mode): the game still works without crowd stats */
  }
  return { ...counts[templateId], total: counts[templateId].A + counts[templateId].B };
}

export function cleanInitials(raw: string): string {
  const letters = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);
  return letters.padEnd(3, '_');
}
