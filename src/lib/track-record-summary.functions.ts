import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

export const getTrackRecordSummary = createServerFn({ method: 'GET' }).handler(async () => {
  const { readTrackRecordSummary } = await import('./track-record-summary.server');
  return readTrackRecordSummary();
});

/** First-screen summary: same snapshot without per-window detail rollups (loaded on demand). */
export const getTrackRecordOverview = createServerFn({ method: 'GET' }).handler(async () => {
  const { readTrackRecordSummary } = await import('./track-record-summary.server');
  const { rollups: _rollups, ...rest } = await readTrackRecordSummary();
  return rest;
});

export const getTrackRecordRollup = createServerFn({ method: 'GET' })
  .inputValidator((d) => z.object({ days: z.union([z.literal(30), z.literal(60), z.literal(90), z.literal(180)]) }).parse(d))
  .handler(async ({ data }) => {
    const { readTrackRecordSummary } = await import('./track-record-summary.server');
    const s = await readTrackRecordSummary();
    return s.rollups[String(data.days)] ?? null;
  });
