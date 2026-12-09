// 新版本發布後，手機上舊頁面要求已被取代嘅程式檔會失敗（"Importing a module script failed"）。
// 遇到呢類錯誤自動重新載入一次最新版本；用 sessionStorage 記時間，避免無限重載。
const KEY = "tx-chunk-reload-at";
const PATTERN = /Importing a module script failed|Failed to fetch dynamically imported module|error loading dynamically imported module|Unable to preload CSS/i;

export function isChunkLoadError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : typeof err === "string" ? err : "";
  return PATTERN.test(msg);
}

export function reloadOnceForChunkError(err: unknown, now = Date.now()): boolean {
  if (typeof window === "undefined" || !isChunkLoadError(err)) return false;
  try {
    const last = Number(window.sessionStorage.getItem(KEY) ?? 0);
    if (now - last < 30_000) return false;
    window.sessionStorage.setItem(KEY, String(now));
  } catch { return false; }
  window.location.reload();
  return true;
}
