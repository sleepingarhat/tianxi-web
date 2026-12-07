import { TX_BASE } from './tx-api';
import { recordModelGates,writeOpsEvent } from './ops-history.server';
/** Only invoked after managed-job authentication; public health reads never persist. */
export async function recordScheduledEngineHealth() {
  try {
    const response=await fetch(`${TX_BASE}/api/analyze/engine-health`,{signal:AbortSignal.timeout(10_000)});
    if(!response.ok)throw new Error(`上游回應 ${response.status}`);
    await recordModelGates(await response.json());return true;
  } catch {
    await writeOpsEvent({eventKey:`api:engine-health:scheduled:${new Date().toISOString().slice(0,13)}`,kind:'api_error',severity:'error',source:'engine-health',route:'/api/public/jobs/telegram-pro-sweep',statusCode:502,message:'排程引擎健康讀取失敗'});
    return false;
  }
}