import { z } from 'zod';
export const horseLookupId = z.string().max(64).regex(/^horse_[A-Za-z0-9]+$/);
export const lookupDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value;
}, '日期無效');