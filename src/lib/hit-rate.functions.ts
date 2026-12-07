// 單日對帳：瀏覽器唔再直接讀 Worker；伺服器帶唯讀憑證讀完整回應，再按會籍分級。
import { createServerFn } from "@tanstack/react-start";
import { z } from 'zod';
import { lookupDate } from './lookup-input';

export const getMeetingHitRate = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({date:lookupDate}).parse(input))
  .handler(async ({ data }) => {
    const [{ workerFetch, WORKER_BASE }, { viewerTier }, { projectHitRate }, { horseDisplayDto }] = await Promise.all([
      import("./site-reader.server"), import("./picks-entitlement.server"), import("./hit-rate-projection"), import("./horse-name"),
    ]);
    const [{knownMeeting},{boundedRead},{setResponseHeader}]=await Promise.all([import('./lookup-boundary.server'),import('./bounded-read.server'),import('@tanstack/react-start/server')]);
    setResponseHeader('Cache-Control','private, no-store');
    if(!await knownMeeting(data.date))throw new Error('未有呢個賽日嘅官方紀錄');
    const body = horseDisplayDto(await boundedRead(`meeting-hit-rate:${data.date}`,60_000,async()=>{
      const r=await workerFetch(`${WORKER_BASE}/api/analyze/hit-rate?date=${data.date}`,{signal:AbortSignal.timeout(15_000)});
      if(!r.ok)throw new Error(`對帳資料暫時未能讀取（${r.status}）`);return r.json();
    }));
    return projectHitRate(body, await viewerTier()) as any;
  });
