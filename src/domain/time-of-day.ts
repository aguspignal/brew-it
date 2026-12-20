/** Local clock times stored as minutes after midnight (0–1439). */
export type MinutesOfDay = number;

export function parseTimeOfDay(hhmm: string): MinutesOfDay {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) throw new Error(`Invalid time "${hhmm}", expected HH:MM`);
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) throw new Error(`Invalid time "${hhmm}"`);
  return h * 60 + min;
}

export function formatTimeOfDay(minutes: MinutesOfDay): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Local midnight of the day containing `ms`. */
export function startOfLocalDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Epoch ms of `minutes` on the local day that is `dayOffset` days from the day of `ms`. */
export function atTimeOfDay(ms: number, minutes: MinutesOfDay, dayOffset = 0): number {
  const d = new Date(ms);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return d.getTime();
}

/** Groups items by the local calendar day of `timeOf(item)`, newest day first. Items keep their order. */
export function groupByLocalDay<T>(
  items: readonly T[],
  timeOf: (item: T) => number,
): { dayMs: number; items: T[] }[] {
  const groups = new Map<number, T[]>();
  for (const item of items) {
    const day = startOfLocalDay(timeOf(item));
    const group = groups.get(day);
    if (group) group.push(item);
    else groups.set(day, [item]);
  }
  return [...groups.entries()].sort(([a], [b]) => b - a).map(([dayMs, group]) => ({ dayMs, items: group }));
}
