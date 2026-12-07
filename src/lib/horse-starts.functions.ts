// 天喜 · 馬匹出賽次數（少仗紅燈用）
// 只讀後端馬匹檔嘅 totalStarts，唔碰模型、唔改任何預測數值。
import { createServerFn } from "@tanstack/react-start";
import { z } from 'zod';
import { horseLookupId } from './lookup-input';

const WORKER_BASE = "https://tianxi-backend.tianxi-entertainment.workers.dev";

export const getHorseStarts = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ids:z.array(horseLookupId).max(60).default([])}).parse(data ?? {}))
  .handler(async ({ data }) => {
    const [{knownHorseIds},{boundedRead}]=await Promise.all([import('./lookup-boundary.server'),import('./bounded-read.server')]);
    const ids=await knownHorseIds(data.ids);
    const entries: (readonly [string,number|null])[]=[];
    // Bound fan-out, including concurrent cache misses.
    for(let i=0;i<ids.length;i+=4) entries.push(...await Promise.all(
      ids.slice(i,i+4).map(async (id) => {
        try {
          const n=await boundedRead(`horse-starts:${id}`,30*60_000,async()=>{
            const res=await fetch(`${WORKER_BASE}/api/horses/${encodeURIComponent(id)}`,{headers:{'user-agent':'tianxi-web'},signal:AbortSignal.timeout(5000)});
            if(!res.ok)throw new Error('馬匹資料暫未能讀取');
            const json=await res.json() as {totalStarts?:unknown};const value=Number(json.totalStarts);
            if(!Number.isInteger(value)||value<0)throw new Error('馬匹出賽次數未能核實');return value;
          });
          return [id,n] as const;
        } catch {
          return [id, null] as const;
        }
      }),
    ));
    const starts: Record<string, number | null> = {};
    for (const [id, n] of entries) starts[id] = n;
    return { starts };
  });
