import { boundedRead } from './bounded-read.server';
import { publicRacingQuery } from './public-racing-evidence.server';

/** Only existing official identities authorize secret-bearing downstream reads. */
export async function knownHorseIds(ids: string[]) {
  if (!ids.length) return [];
  const sorted = [...new Set(ids)].sort();
  return boundedRead(`horse-identities:${sorted.join(',')}`, 60_000, async () => {
    const rows = await publicRacingQuery<{id:string}>(
      `SELECT id FROM horses WHERE id IN (${sorted.map(()=>'?').join(',')})`, sorted);
    const allowed = new Set(sorted);
    return rows.map(r=>r.id).filter(id=>allowed.has(id));
  });
}
export async function knownMeeting(date: string) {
  const dates = await boundedRead('official-meeting-dates', 300_000, async () => {
    const rows = await publicRacingQuery<{date:string}>('SELECT DISTINCT date FROM race_meetings ORDER BY date DESC LIMIT 10000');
    if (rows.length >= 10000) throw new Error('賽日目錄未能完整讀取');
    return rows.map(r=>r.date);
  });
  return dates.includes(date);
}