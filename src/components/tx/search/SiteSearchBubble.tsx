import mascot from "@/assets/tianxi-mascot-front.webp.asset.json";
import { lazy, Suspense, useEffect, useRef, useState } from "react";

const Mascot3D = lazy(() => import("./Mascot3D"));
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { searchSite } from "@/lib/site-search.functions";

/** Pro 專屬站內 AI 搜尋氣泡；必須包喺 TierGate min="pro" silent 入面。 */
export function SiteSearchBubble() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [mounted, setMounted] = useState(false);
  const [hover, setHover] = useState(false);
  const [pos, setPos] = useState<{ right: number; bottom: number } | null>(null);
  const drag = useRef<{ sx: number; sy: number; r: number; b: number; moved: boolean } | null>(null);
  const SIZE = 80;
  const clamp = (r: number, b: number) => ({
    right: Math.min(Math.max(r, 4), window.innerWidth - SIZE - 4),
    bottom: Math.min(Math.max(b, 4), window.innerHeight - SIZE - 4),
  });
  useEffect(() => {
    setMounted(true);
    try {
      const v = JSON.parse(localStorage.getItem("tx-search-bubble-pos") ?? "null");
      if (v && typeof v.right === "number" && typeof v.bottom === "number") setPos(clamp(v.right, v.bottom));
    } catch { /* 忽略 */ }
    const onResize = () => setPos((p) => (p ? clamp(p.right, p.bottom) : p));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const onDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    drag.current = { sx: e.clientX, sy: e.clientY, r: window.innerWidth - rect.right, b: window.innerHeight - rect.bottom, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (!d.moved && Math.hypot(dx, dy) < 6) return;
    d.moved = true;
    setPos(clamp(d.r - dx, d.b - dy));
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.moved) {
      setPos((p) => { if (p) try { localStorage.setItem("tx-search-bubble-pos", JSON.stringify(p)); } catch { /* 忽略 */ } return p; });
    } else setOpen((v) => !v);
  };
  const onLeftSide = mounted && pos ? window.innerWidth - pos.right - SIZE / 2 < window.innerWidth / 2 : false;
  const run = useServerFn(searchSite);
  const m = useMutation({ mutationFn: (query: string) => run({ data: { query } }) });
  return (
    <div className={pos ? "fixed z-40 flex flex-col" : "fixed bottom-28 right-3 z-40 flex flex-col lg:bottom-6"} style={pos ? (onLeftSide ? { left: window.innerWidth - pos.right - SIZE, bottom: pos.bottom, alignItems: "flex-start" } : { right: pos.right, bottom: pos.bottom, alignItems: "flex-end" }) : { alignItems: "flex-end" }}>
      {open && (
        <div className="mb-3 w-[min(92vw,380px)] rounded-lg border border-hairline bg-paper p-3 shadow-lg">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-serif-tc text-[14px] font-bold text-ink">站內 AI 搜尋 <span className="text-[11px] text-gold">Pro</span></span>
            <button type="button" onClick={() => setOpen(false)} className="text-[12px] text-ink-3" aria-label="關閉搜尋">關閉</button>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) m.mutate(q.trim()); }} className="flex gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={200} placeholder="例如：凍結點樣核對？" aria-label="搜尋內容" className="min-w-0 flex-1 rounded border border-hairline bg-paper-2 px-2 py-1.5 text-[13px] text-ink" />
            <button type="submit" disabled={m.isPending} className="shrink-0 rounded border border-gold px-3 text-[13px] text-ink">{m.isPending ? "搜尋中" : "搜尋"}</button>
          </form>
          <div className="mt-2 max-h-[50vh] space-y-2 overflow-y-auto">
            {m.isError && <p className="text-[12px] text-ink-3">搜尋暫時未能使用，請稍後再試</p>}
            {m.data?.error && <p className="text-[12px] text-ink-3">{m.data.error}</p>}
            {m.data && !m.data.error && m.data.hits.length === 0 && <p className="text-[12px] text-ink-3">搵唔到相關內容</p>}
            {m.data?.hits.map((h, i) => (
              <div key={i} className="border-t border-hairline pt-2">
                <p className="line-clamp-4 whitespace-pre-line text-[12px] leading-relaxed text-ink-2">{h.text}</p>
                {h.url && <a href={h.url} className="mt-1 block truncate text-[11px] text-gold">{h.url.replace(/^https:\/\/(www\.)?tianxi\.racing/, "") || "/"}</a>}
              </div>
            ))}
          </div>
        </div>
      )}
      <button type="button" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { drag.current = null; }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen((v) => !v); } }} title="撳一下搜尋；按住拖動可移位" onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)} aria-label="開啟站內 AI 搜尋" className="relative block h-20 w-20 cursor-grab touch-none select-none bg-transparent transition-transform active:scale-95">
        {mounted ? (
          <Suspense fallback={<img src={mascot.url} alt="" width={80} height={80} className="h-full w-full object-contain" />}>
            <Mascot3D active={hover || open} />
          </Suspense>
        ) : (
          <img src={mascot.url} alt="" width={80} height={80} className="h-full w-full object-contain" />
        )}
      </button>
    </div>
  );
}
