import { afterEach,describe,expect,it,vi } from 'vitest';
import { createBoundedReader } from './bounded-read.server';
afterEach(()=>vi.useRealTimers());
describe('bounded private upstream reads',()=>{
  it('coalesces identical requests; cached values cannot be mutated by another viewer',async()=>{
    const read=createBoundedReader();const load=vi.fn(async()=>({secret:[1,2]}));
    const [a,b]=await Promise.all([read('x',1000,load),read('x',1000,load)]);
    a.secret.push(3);expect(b.secret).toEqual([1,2]);expect(load).toHaveBeenCalledTimes(1);
    expect((await read('x',1000,load)).secret).toEqual([1,2]);
  });
  it('failed reads do not masquerade as cached empty success',async()=>{
    const read=createBoundedReader();const load=vi.fn().mockRejectedValueOnce(new Error('failed')).mockResolvedValue(42);
    await expect(read('x',1000,load)).rejects.toThrow('failed');expect(await read('x',1000,load)).toBe(42);expect(load).toHaveBeenCalledTimes(2);
  });
  it('rejects extra concurrent misses before loader starts',async()=>{
    const read=createBoundedReader(2,1);let release:()=>void=()=>{};
    const first=read('a',1000,()=>new Promise<void>(r=>{release=r;}));await Promise.resolve();
    const extra=vi.fn(async()=>1);await expect(read('b',1000,extra)).rejects.toThrow('繁忙');expect(extra).not.toHaveBeenCalled();release();await first;
  });
  it('bounds cache entries and miss rate',async()=>{
    vi.useFakeTimers();vi.setSystemTime(new Date('2026-12-06T00:00:00Z'));
    const read=createBoundedReader(1,2,2);const load=vi.fn(async()=>1);
    await read('a',1000,load);await read('b',1000,load);
    await expect(read('a',1000,load)).rejects.toThrow('繁忙');expect(load).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(60_000);expect(await read('a',1000,load)).toBe(1);
  });
});