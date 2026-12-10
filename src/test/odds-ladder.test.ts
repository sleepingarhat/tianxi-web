import { describe, expect, it } from 'vitest';
import { dueOffset, parseLadder } from '@/lib/odds-ladder';

const post = Date.parse('2026-12-13T12:45:00+08:00');
describe('odds ladder', () => {
  it('captures each of T-30/15/10/5/2/1 and nothing else', () => {
    for (const off of [30, 15, 10, 5, 2, 1]) expect(dueOffset(post - off * 60_000 + 5_000, post)).toBe(off);
    expect(dueOffset(post - 20 * 60_000, post)).toBeNull();
    expect(dueOffset(post - 90 * 60_000, post)).toBeNull();
    expect(dueOffset(post + 30_000, post)).toBeNull();
  });
  it('rejects a pool from another meeting date', () => {
    const pool = (t: string) => ({ id: `MTG_20261213_0001${t}1`, oddsType: t, oddsNodes: [{ combString: '01', oddsValue: '3.5' }], investment: '1000' });
    expect(parseLadder('2026-12-13', [pool('WIN'), pool('PLA')], [pool('WIN'), pool('PLA')]).runners[0]).toEqual({ horseNumber: 1, winOdds: 3.5, plaOdds: 3.5 });
    expect(() => parseLadder('2026-12-10', [pool('WIN'), pool('PLA')], [pool('WIN'), pool('PLA')])).toThrow('odds-pool-date-mismatch');
  });
});
