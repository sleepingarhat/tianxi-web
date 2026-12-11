import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { txApi, cleanTime, fmtMeetingDate } from "@/lib/tx-api";
import { getViewerFrozenRacing } from "@/lib/frozen-reconciliation.functions";
import { PUBLIC_METRICS as M, ENGINE_LABEL } from "@/lib/public-metrics";
import { useAuthState } from "@/lib/useAuthState";
import { useTodayPicks } from "@/lib/use-today-picks";
import { HomePicksLink } from "./HomePicksLink";

const p2 = (n: number) => String(n).padStart(2, "0");

function lockTarget(date: string, start: string | null): Date | null {
  const t = cleanTime(start);
  if (!t) return null;
  const d = new Date(`${date}T${t}:00+08:00`);
  return Number.isFinite(d.getTime()) ? new Date(d.getTime() - 90 * 60_000) : null;
}

function left(ms: number) {
  if (ms <= 0) return "已凍結";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const hms = `${p2(Math.floor((s % 86400) / 3600))}:${p2(Math.floor((s % 3600) / 60))}:${p2(s % 60)}`;
  return d > 0 ? `${d}日 ${hms}` : hms;
}

const hkTime = (iso?: string | null) => iso ? new Date(iso).toLocaleString("zh-HK", { timeZone: "Asia/Hong_Kong", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }) : "—";

export function HonestNumbersCard() {
  const { userId, signedIn } = useAuthState();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const meeting = useQuery({ queryKey: ["smartCurrent", "home-honest"], queryFn: () => txApi.smartCurrent(), staleTime: 60_000 });
  const date = meeting.data?.date ?? null;
  const venue = meeting.data?.venue ?? null;
  const tp = useTodayPicks();
  const firstRace = (tp.date === date ? tp.races : [])[0] as { startTime?: string | null } | undefined;
  const start = firstRace?.startTime ?? null;
  const engineLock = (tp.engine as { lockAt?: string } | undefined)?.lockAt;
  const lock = engineLock && tp.date === date ? new Date(engineLock) : date ? lockTarget(date, start) : null;
  const locked = !!lock && now !== null && now >= lock.getTime();
  const readFrozen = useServerFn(getViewerFrozenRacing);
  const frozen = useQuery({
    queryKey: ["home-frozen-proof", date, userId],
    queryFn: async () => await readFrozen({ data: { date: date! } }) as { frozen?: boolean; lockAt?: string; snapshot?: { sha256?: string; capturedAt?: string }; identityCheck?: { status?: string } },
    enabled: !!date && locked && signedIn !== null,
    staleTime: 5 * 60_000, retry: 1,
  });
  const sha = frozen.data?.snapshot?.sha256 ?? null;
  const consistent = frozen.data?.identityCheck?.status?.startsWith("matched") ?? false;
  const venueName = meeting.data?.venueName ?? (venue === "HV" ? "跑馬地" : venue === "ST" ? "沙田" : "");

  return (
    <section aria-labelledby="honest-numbers" className="mx-5 mt-6 rounded-[12px] border border-gold-strong/50 bg-paper-2 p-4 md:mx-10 md:p-5" data-testid="honest-numbers">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <h2 id="honest-numbers" className="min-w-0 font-serif-tc text-[17px] font-bold text-ink md:text-[20px]">天喜四揀而家準成點？</h2>
        <span className="shrink-0 rounded-full border border-hairline bg-paper px-2 py-0.5 font-mono-tx text-[11px] font-bold text-ink-2">{ENGINE_LABEL}</span>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="rounded-[8px] border border-gold-strong/60 bg-gold-bg p-3">
          <p className="text-[12px] font-bold text-ink-2">天喜四揀平均（正式凍結）</p>
          <p className="tabnum mt-1 font-mono-tx text-[26px] font-bold text-ink">{M.tianxiTop4Avg.toFixed(2)}<span className="text-[13px] text-ink-2"> 匹／場</span></p>
        </div>
        <div className="rounded-[8px] border border-hairline bg-paper p-3">
          <p className="text-[12px] font-bold text-ink-2">同場 T−90 熱門平均</p>
          <p className="tabnum mt-1 font-mono-tx text-[26px] font-bold text-ink">{M.t90FavouriteAvg.toFixed(2)}<span className="text-[13px] text-ink-2"> 匹／場</span></p>
          <p className="mt-0.5 text-[11px] text-ink-2">{M.t90Sample.races} 場／{M.t90Sample.meetings} 個賽日 · {M.t90Sample.dateRange}</p>
        </div>
        <div className="rounded-[8px] border border-hairline bg-paper p-3">
          <p className="text-[12px] font-bold text-ink-2">收市熱門平均</p>
          <p className="tabnum mt-1 font-mono-tx text-[26px] font-bold text-ink">{M.closingFavouriteAvg.toFixed(3)}<span className="text-[13px] text-ink-2"> 匹／場</span></p>
        </div>
      </div>
      <p className="mt-2 text-[12px] leading-relaxed text-ink-2">
        計法：每場四揀有幾多匹跑入頭四。<b className="text-ink">目標係 3／4，係目標、未達到</b>；而家天喜仲低過熱門，照實列出。
        <Link to="/model" className="ml-1 font-bold text-gold underline underline-offset-4">睇公開戰績及模型說明 →</Link>
      </p>

      <div className="mt-3 grid grid-cols-1 gap-2 border-t border-hairline pt-3 text-[12px] sm:grid-cols-2">
        <div>
          <p className="font-bold text-ink">今日賽日</p>
          <p className="text-ink-2">{meeting.isLoading ? "讀取中…" : date ? `${fmtMeetingDate(date)} ${venueName}` : "未有賽日資料"}</p>
          <p className="mt-1 text-ink-2">T−90 凍結倒數：<b className="tabnum font-mono-tx text-ink">{lock && now !== null ? left(lock.getTime() - now) : "排位公布後顯示"}</b></p>
        </div>
        <div data-testid="freeze-proof">
          <p className="font-bold text-ink">凍結證明</p>
          {!locked ? <p className="text-ink-2">未到鎖定時間；首場前 90 分鐘凍結後顯示時間戳同指紋。</p>
            : frozen.isLoading ? <p className="text-ink-2">核對凍結副本中…</p>
            : frozen.data?.frozen && sha ? <ul className="space-y-0.5 text-ink-2">
                <li>凍結時間：<span className="tabnum font-mono-tx text-ink">{hkTime(frozen.data.snapshot?.capturedAt ?? frozen.data.lockAt)}</span></li>
                <li>版本指紋：<span className="font-mono-tx text-ink">{sha.slice(0, 8)}</span></li>
                <li>巡查：<b className={consistent ? "text-win" : "text-loss"}>{consistent ? "一致" : "待核"}</b></li>
              </ul>
            : <p className="text-loss">暫時核對唔到凍結副本，唔會當成已凍結。</p>}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <HomePicksLink signedIn={signedIn} />
        <Link to="/freeze-ledger" className="rounded-[8px] border border-hairline bg-paper px-3 py-2 text-[13px] font-bold text-ink">凍結對帳表</Link>
      </div>
    </section>
  );
}
