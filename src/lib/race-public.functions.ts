import { createServerFn } from "@tanstack/react-start";
import { canonicalRaceId, TX_BASE, type Meeting } from "./tx-api";
import type { PublicRace } from "./race-seo";
import { z } from 'zod';
import { lookupDate } from './lookup-input';
import { publicRaceProjection } from './public-race-projection';

export const getPublicRacePage = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => {
    const {id}=z.object({id:z.string().max(40).optional()}).parse(input ?? {});
    if(!id)return {id:''};
    if(!/^race_\d{4}-\d{2}-\d{2}_(ST|HV)_[1-9]\d?$/.test(id)||!canonicalRaceId(id))throw new Error('場次識別無效');
    lookupDate.parse(id.slice(5,15));return {id};
  })
  .handler(async ({ data }): Promise<{ race: PublicRace | null; next: Meeting | null }> => {
    const [{boundedRead},{knownMeeting}]=await Promise.all([import('./bounded-read.server'),import('./lookup-boundary.server')]);
    const read = async (path: string, ms = 15_000) => {
      return boundedRead(`public-race:${path}`,60_000,async()=>{
      const response = await fetch(`${TX_BASE}${path}`, { credentials: "omit", signal: AbortSignal.timeout(ms) });
      if (response.status === 404) return null;
      if (!response.ok) throw new Error("賽事資料暫時未能讀取，請稍後再試。");
      return response.json();
      });
    };
    if (!data.id) return { race: null, next: await read("/api/meetings/next") as Meeting | null };
    const parts = data.id.split("_");
    const date = parts[1] || "";
    if(!await knownMeeting(date))return {race:null,next:null};
    const meeting=await read(`/api/meetings/${date}`,8_000) as Meeting|null;
    if (!meeting || meeting.date !== date || meeting.venue !== parts[2]) return { race: null, next: null };
    const summary = meeting.races?.find(r => r.id === data.id);
    if(!summary)return {race:null,next:null};
    const direct=await read(`/api/races/${encodeURIComponent(summary.id)}`,6_000).catch(()=>null) as PublicRace|null;
    const selected=direct?.id===summary.id&&(direct.horses?.length||direct.entries?.length)?direct:summary;
    return {race:publicRaceProjection({...selected,meetingDate:date,venue:meeting.venue}),next:null};
  });