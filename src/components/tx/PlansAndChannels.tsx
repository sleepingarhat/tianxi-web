import { Link } from "@tanstack/react-router";
import { useFoundingInfo } from "@/lib/founding-info";
import { PRO_PRICING as P } from "@/lib/public-metrics";

const ROWS: [string, boolean, boolean][] = [
  ["今日四揀（示範場免登記）", true, true],
  ["公開對帳、凍結紀錄、戰績", true, true],
  ["SHAP 解釋（每匹點解入選）", false, true],
  ["Blackbook 愛駒無限追蹤", false, true],
  ["Telegram Pro 即時推送", false, true],
  ["回測篩選", false, true],
  ["MCP Token（AI 工具唯讀接駁）", false, true],
];

const mark = (on: boolean) => <span aria-label={on ? "有" : "冇"} className={on ? "font-bold text-win" : "text-ink-3"}>{on ? "✓" : "—"}</span>;

export function PlansAndChannels() {
  const founding = useFoundingInfo();
  const f = founding.data;
  return (
    <>
      <section aria-labelledby="plans" className="border-t border-hairline px-5 py-8 md:px-10" data-testid="plans">
        <h2 id="plans" className="font-serif-tc text-[20px] font-bold text-ink">免費 vs Pro</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[300px] text-left text-[13px]">
            <caption className="sr-only">免費會員同 Pro 功能對照</caption>
            <thead><tr className="border-b border-hairline text-ink-2"><th scope="col" className="py-2 pr-2">功能</th><th scope="col" className="w-16 py-2 text-center">免費（永久）</th><th scope="col" className="w-16 py-2 text-center">Pro</th></tr></thead>
            <tbody className="divide-y divide-hairline">
              {ROWS.map(([label, free, pro]) => <tr key={label}><td className="py-2 pr-2 text-ink">{label}</td><td className="text-center">{mark(free)}</td><td className="text-center">{mark(pro)}</td></tr>)}
            </tbody>
          </table>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <div className="rounded-[10px] border border-gold-strong/50 bg-gold-bg p-3">
            <p className="text-[12px] font-bold text-ink-2">Pro 定價</p>
            <p className="tabnum mt-1 font-mono-tx text-[22px] font-bold text-ink">HK${P.stripeWeeklyHkd}<span className="text-[13px] text-ink-2"> ／週</span></p>
            <p className="mt-1 text-[12px] text-ink-2">加密貨幣：US${P.cryptoUsd}／{P.cryptoWeeks} 週一次付 · 首 200 名創始會員送 52 週（價值 HK${P.foundingValueHkd.toLocaleString()}）</p>
            <p className="mt-2 text-[12px] leading-relaxed text-ink">{P.status}</p>
          </div>
          <div className="rounded-[10px] border border-hairline bg-paper-2 p-3" data-testid="member-progress">
            <p className="text-[12px] font-bold text-ink-2">免費會員進度（200 人門檻）</p>
            {f ? <>
              <p className="tabnum mt-1 font-mono-tx text-[22px] font-bold text-ink">{f.total}<span className="text-[13px] text-ink-2"> ／ {f.threshold} 人</span></p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper-3" role="progressbar" aria-valuemin={0} aria-valuemax={f.threshold} aria-valuenow={f.total} aria-label="免費會員進度"><div className="h-full bg-gold" style={{ width: `${Math.min(100, (f.total / f.threshold) * 100)}%` }} /></div>
            </> : <p className="mt-1 text-[15px] font-bold text-ink">進行中</p>}
            <Link to="/membership" className="mt-2 inline-block text-[12px] font-bold text-gold underline underline-offset-4">會員詳情 →</Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="channels" className="border-t border-hairline px-5 py-8 md:px-10" data-testid="channels">
        <h2 id="channels" className="font-serif-tc text-[20px] font-bold text-ink">已上線：Telegram 推送同 Pro MCP</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <div className="rounded-[10px] border border-hairline bg-paper-2 p-4 text-[13px] leading-relaxed text-ink-2">
            <h3 className="font-serif-tc text-[16px] font-bold text-ink">Telegram</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li><b className="text-ink">點加入：</b>公開頻道任何人可入 <a href="https://t.me/tianxi_racing" target="_blank" rel="noopener noreferrer" className="font-bold text-gold underline">t.me/tianxi_racing</a>；Pro 私人頻道喺「會員」頁連結帳戶後申請，系統核實 Pro 先批准。</li>
              <li><b className="text-ink">幾時推：</b>賽後推送賽果對帳。</li>
              <li><b className="text-ink">點靜音／退出：</b>喺 Telegram 頻道頁按「靜音」或「離開頻道」；Pro 連結可喺會員頁解除。</li>
            </ul>
          </div>
          <div className="rounded-[10px] border border-hairline bg-paper-2 p-4 text-[13px] leading-relaxed text-ink-2">
            <h3 className="font-serif-tc text-[16px] font-bold text-ink">Pro MCP（已上線）</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li><b className="text-ink">Token：</b>Pro 會員喺「會員」頁建立 MCP Token，只顯示一次，可隨時撤銷。</li>
              <li><b className="text-ink">點用：</b>AI 工具接駁 <code className="font-mono-tx text-ink">https://tianxi.racing/api/mcp</code>，以 <code className="font-mono-tx text-ink">Authorization: Bearer &lt;Token&gt;</code> 驗證。</li>
              <li><b className="text-ink">權限：</b>唯讀，提供 <code className="font-mono-tx text-ink">search</code>（天喜站內搜尋）工具，唔可以改任何資料。</li>
            </ul>
            <Link to="/membership" className="mt-2 inline-block text-[12px] font-bold text-gold underline underline-offset-4">管理 MCP Token →</Link>
          </div>
        </div>
      </section>
    </>
  );
}
