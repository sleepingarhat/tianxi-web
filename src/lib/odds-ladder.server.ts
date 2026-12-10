import { dueOffset, parseLadder } from './odds-ladder';
import { raceStartedAt } from './racing-results-failures';
import { publicRacingQuery } from './public-racing-evidence.server';

// Whitelisted HKJC betting-site queries (same text as hkjc-api 1.0.5); edits are rejected upstream.
const ODDS_QUERY = `
query racing($date: String, $venueCode: String, $oddsTypes: [OddsType], $raceNo: Int) {
  raceMeetings(date: $date, venueCode: $venueCode) {
    pmPools(oddsTypes: $oddsTypes, raceNo: $raceNo) {
      id
      status
      sellStatus
      oddsType
      lastUpdateTime
      guarantee
      minTicketCost
      name_en
      name_ch
      leg {
        number
        races
      }
      cWinSelections {
        composite
        name_ch
        name_en
        starters
      }
      oddsNodes {
        combString
        oddsValue
        hotFavourite
        oddsDropValue
        bankerOdds {
          combString
          oddsValue
        }
      }
    }
  }
}`;
const POOL_QUERY = `
query racing($date: String, $venueCode: String, $oddsTypes: [OddsType], $raceNo: Int) {
  raceMeetings(date: $date, venueCode: $venueCode) {
    totalInvestment
    poolInvs: pmPools(oddsTypes: $oddsTypes, raceNo: $raceNo) {
      id
      leg {
        number
        races
      }
      status
      sellStatus
      oddsType
      investment
      mergedPoolId
      lastUpdateTime
    }
  }
}`;

async function gql(query: string, variables: Record<string, unknown>) {
  const r = await fetch('https://info.cld.hkjc.com/graphql/base/', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://bet.hkjc.com', referer: 'https://bet.hkjc.com/' },
    body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`hkjc-odds-http-${r.status}`);
  const text = await r.text();
  const json = JSON.parse(text);
  if (json?.errors?.length) throw new Error('hkjc-odds-graphql-error');
  return { json, text };
}

const hkDate = (ms: number) => new Date(ms + 8 * 3600_000).toISOString().slice(0, 10);
let cardCache: { date: string; at: number; races: Array<{ venue: string; raceNumber: number; postMs: number }> } | null = null;

async function todaysRaces(date: string, now: number) {
  if (cardCache && cardCache.date === date && now - cardCache.at < 10 * 60_000) return cardCache.races;
  const rows = await publicRacingQuery<{ venue: string; raceNumber: number; postTime: string | null }>(
    'SELECT venue, race_number raceNumber, MAX(post_time) postTime FROM entries_upcoming WHERE race_date=? AND race_number BETWEEN 1 AND 14 GROUP BY venue, race_number', [date]);
  const races = rows.flatMap((r) => { const postMs = raceStartedAt(r.postTime, date); return postMs ? [{ venue: r.venue, raceNumber: r.raceNumber, postMs }] : []; });
  cardCache = { date, at: now, races };
  return races;
}

async function sha256(text: string) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))), (n) => n.toString(16).padStart(2, '0')).join('');
}

/** Caller authenticated by managed cron. Append-only; duplicates are ignored. */
export async function runOddsLadder(now = Date.now()) {
  const date = hkDate(now);
  const races = await todaysRaces(date, now);
  if (!races.length) return { date, action: 'no-meeting' };
  const due = races.flatMap((r) => { const off = dueOffset(now, r.postMs); return off ? [{ ...r, off }] : []; });
  if (!due.length) return { date, action: 'nothing-due' };
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const results = [];
  for (const r of due) {
    try {
      const vars = { date, venueCode: r.venue, raceNo: r.raceNumber, oddsTypes: ['WIN', 'PLA'] };
      const [odds, pools] = await Promise.all([gql(ODDS_QUERY, vars), gql(POOL_QUERY, vars)]);
      const capturedAt = new Date().toISOString();
      const p = parseLadder(date, odds.json?.data?.raceMeetings?.[0]?.pmPools ?? [], pools.json?.data?.raceMeetings?.[0]?.poolInvs ?? []);
      if (!p.runners.length) throw new Error('odds-empty');
      const ins = await supabaseAdmin.from('racing_odds_ladder_captures').upsert({
        race_date: date, venue: r.venue, race_number: r.raceNumber, offset_minutes: r.off, post_time: new Date(r.postMs).toISOString(), captured_at: capturedAt,
        hkjc_win_last_update: p.winLastUpdate, hkjc_pla_last_update: p.plaLastUpdate, win_pool_total: p.winTotal, pla_pool_total: p.plaTotal,
        win_sell_status: p.winSell, pla_sell_status: p.plaSell, runner_count: p.runners.length,
        raw_odds: odds.json, raw_pools: pools.json, raw_sha256: await sha256(odds.text + '\n' + pools.text),
      }, { onConflict: 'race_date,venue,race_number,offset_minutes', ignoreDuplicates: true }).select('id');
      if (ins.error) throw new Error('odds-capture-write-failed');
      const id = ins.data?.[0]?.id;
      if (!id) { results.push({ race: r.raceNumber, off: r.off, action: 'already-captured' }); continue; }
      const rw = await supabaseAdmin.from('racing_odds_ladder_runners').insert(p.runners.map((x) => ({
        capture_id: id, race_date: date, venue: r.venue, race_number: r.raceNumber, offset_minutes: r.off,
        horse_number: x.horseNumber, win_odds: x.winOdds, pla_odds: x.plaOdds, captured_at: capturedAt })));
      if (rw.error) throw new Error('odds-runner-write-failed');
      results.push({ race: r.raceNumber, off: r.off, action: 'captured', runners: p.runners.length });
    } catch (e) {
      results.push({ race: r.raceNumber, off: r.off, action: 'error', reason: e instanceof Error ? e.message : 'unknown' });
    }
  }
  return { date, action: 'ran', results };
}
