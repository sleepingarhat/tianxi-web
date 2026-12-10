// Research-only pre-race odds ladder. Never feeds T-90 frozen picks or model features.
export const LADDER_OFFSETS = [30, 15, 10, 5, 2, 1] as const;
const EARLY_MS = 15_000; // cron may fire a little before the exact minute
const LATE_MS = 45_000;  // cron fires within ~10s; windows must not overlap (T-2 vs T-1 are 60s apart)

/** Which ladder offset (minutes before post) is due now, if any. */
export function dueOffset(nowMs: number, postMs: number): number | null {
  const remaining = postMs - nowMs;
  for (const off of LADDER_OFFSETS) {
    const target = off * 60_000;
    if (remaining <= target + EARLY_MS && remaining > target - LATE_MS) return off;
  }
  return null;
}

export type LadderRunner = { horseNumber: number; winOdds: number | null; plaOdds: number | null };

function num(v: unknown): number | null {
  const n = typeof v === 'number' ? v : Number(String(v ?? '').trim());
  return String(v ?? '').trim() !== '' && Number.isFinite(n) ? n : null;
}

/** Pool ids look like MTG_20261213_0001WIN1; refuse a pool from a different meeting date. */
export function poolMatchesDate(poolId: unknown, date: string): boolean {
  return typeof poolId === 'string' && poolId.startsWith(`MTG_${date.replaceAll('-', '')}_`);
}

type Pool = { id?: unknown; oddsType?: unknown; lastUpdateTime?: unknown; sellStatus?: unknown; investment?: unknown; oddsNodes?: Array<{ combString?: unknown; oddsValue?: unknown }> };

export function parseLadder(date: string, oddsPools: Pool[], invPools: Pool[]) {
  const pick = (list: Pool[], t: string) => list.find((p) => p?.oddsType === t);
  const win = pick(oddsPools, 'WIN'), pla = pick(oddsPools, 'PLA');
  const winInv = pick(invPools, 'WIN'), plaInv = pick(invPools, 'PLA');
  for (const p of [win, pla, winInv, plaInv]) if (!p || !poolMatchesDate(p.id, date)) throw new Error('odds-pool-date-mismatch');
  const runners = new Map<number, LadderRunner>();
  const add = (p: Pool, key: 'winOdds' | 'plaOdds') => {
    for (const n of p.oddsNodes ?? []) {
      const h = Number(n?.combString);
      if (!Number.isInteger(h) || h <= 0) continue;
      const r = runners.get(h) ?? { horseNumber: h, winOdds: null, plaOdds: null };
      r[key] = num(n?.oddsValue);
      runners.set(h, r);
    }
  };
  add(win!, 'winOdds'); add(pla!, 'plaOdds');
  return {
    runners: [...runners.values()].sort((a, b) => a.horseNumber - b.horseNumber),
    winLastUpdate: typeof win!.lastUpdateTime === 'string' && win!.lastUpdateTime ? win!.lastUpdateTime : null,
    plaLastUpdate: typeof pla!.lastUpdateTime === 'string' && pla!.lastUpdateTime ? pla!.lastUpdateTime : null,
    winSell: String(win!.sellStatus ?? ''), plaSell: String(pla!.sellStatus ?? ''),
    winTotal: num(winInv!.investment), plaTotal: num(plaInv!.investment),
  };
}
