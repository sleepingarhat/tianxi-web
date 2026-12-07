import { afterEach,beforeEach,describe,expect,it,vi } from 'vitest';
const mocks=vi.hoisted(()=>({fetch:vi.fn(),known:vi.fn(),query:vi.fn(),tier:vi.fn()}));
vi.mock('@tanstack/react-start',()=>({createServerFn:()=>{
  const b={inputValidator:(v:(x:unknown)=>unknown)=>{validate=v;return b;},handler:(h:(x:{data:any})=>unknown)=>(x:{data:unknown})=>h({data:validate(x.data)})};let validate=(x:unknown)=>x;return b;
}}));
vi.mock('@tanstack/react-start/server',()=>({setResponseHeader:vi.fn()}));
vi.mock('./lookup-boundary.server',()=>({knownMeeting:(d:string)=>mocks.known(d),knownHorseIds:(ids:string[])=>mocks.known(ids)}));
vi.mock('./bounded-read.server',()=>({boundedRead:(_k:string,_t:number,load:()=>unknown)=>load()}));
vi.mock('./picks-entitlement.server',()=>({viewerTier:()=>mocks.tier()}));
import {getPublicRacePage} from './race-public.functions';
import {getHorseStarts} from './horse-starts.functions';
import {getMeetingHitRate} from './hit-rate.functions';
beforeEach(()=>{vi.clearAllMocks();vi.stubGlobal('fetch',mocks.fetch);mocks.known.mockResolvedValue(true);mocks.tier.mockResolvedValue('guest');});
afterEach(()=>vi.unstubAllGlobals());
describe('server-selected public lookup boundaries',()=>{
  it.each(['race_2026-12-06_ST_999999','race_2026-02-30_ST_1','junk'])('malformed race %s never calls upstream',id=>{
    expect(()=>getPublicRacePage({data:{id}})).toThrow();expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it('unknown meeting and unknown race never trigger detail reads',async()=>{
    mocks.known.mockResolvedValue(false);expect(await getPublicRacePage({data:{id:'race_2026-12-06_ST_1'}})).toEqual({race:null,next:null});expect(mocks.fetch).not.toHaveBeenCalled();
    mocks.known.mockResolvedValue(true);mocks.fetch.mockResolvedValue(new Response(JSON.stringify({date:'2026-12-06',venue:'ST',races:[]})));
    expect(await getPublicRacePage({data:{id:'race_2026-12-06_ST_1'}})).toEqual({race:null,next:null});expect(mocks.fetch).toHaveBeenCalledTimes(1);
  });
  it('known race only returns official field allowlist',async()=>{
    const id='race_2026-12-06_ST_1';mocks.fetch.mockImplementation(async(url:string)=>new Response(JSON.stringify(url.includes('/meetings/')?{date:'2026-12-06',venue:'ST',races:[{id,raceNumber:1}]}:{id,raceNumber:1,picks:[{pWin:0.9}],horses:[{id:'horse_J062',nameCh:'測試',pWin:0.9}]})));
    const result=await getPublicRacePage({data:{id}});expect(result.race?.horses?.[0]?.nameCh).toBe('測試');expect(result.race).not.toHaveProperty('picks');expect(result.race?.horses?.[0]).not.toHaveProperty('pWin');
  });
  it('oversized horse batch is rejected before external work',()=>{
    expect(()=>getHorseStarts({data:{ids:Array(61).fill('horse_J062')}})).toThrow();expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it('unknown horse identity is never forwarded',async()=>{
    mocks.known.mockResolvedValue([]);expect(await getHorseStarts({data:{ids:['horse_UNKNOWN']}})).toEqual({starts:{}});expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it('impossible calendar dates and unknown meeting cannot query hit-rate',async()=>{
    expect(()=>getMeetingHitRate({data:{date:'2026-02-30'}})).toThrow();mocks.known.mockResolvedValue(false);
    await expect(getMeetingHitRate({data:{date:'2026-12-06'}})).rejects.toThrow('官方紀錄');expect(mocks.fetch).not.toHaveBeenCalled();
  });
});