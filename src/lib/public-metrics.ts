/** 全站公開數字口徑（唯一來源）。正式成績只用凍結戰績；候選模型數字必須另標「候選、未升版、未通過研究驗收」。 */
export const ENGINE_LABEL = "TX-Oracle v3";

export const PUBLIC_METRICS = {
  /** 天喜正式凍結四揀平均命中匹數（每場） */
  tianxiTop4Avg: 1.89,
  /** 同場 T−90 熱門頭四平均（同場比較） */
  t90FavouriteAvg: 2.17,
  t90Sample: { races: 53, meetings: 7, dateRange: "2026-11-18 至 12-09" },
  /** 收市熱門頭四平均 */
  closingFavouriteAvg: 2.231,
  /** 目標，唔係已達標 */
  target: 3,
} as const;

export const CANDIDATE_LABEL = "候選、未升版、未通過研究驗收";

/** p_win 由 Harville 推出，未校準；不得宣稱已校準。 */
export const PWIN_STATUS = "p_win 由 Harville 公式推出，暫未校準，只作排序參考";

export const PRO_PRICING = {
  stripeWeeklyHkd: 78,
  cryptoUsd: 416,
  cryptoWeeks: 52,
  foundingValueHkd: 4056,
  status: "現階段唔收款，付款驗收及批准後先開始收費；滿 200 人唔自動開閘；取消／退款條款待驗收後公布。",
} as const;

export const COMPLIANCE_NOTICE =
  "預測只供參考，唔保證中獎；過往成績唔代表將來表現。只限 18 歲或以上；切勿沉迷賭博；平和基金熱線 1834 633；向非法／海外莊家下注屬違法。與香港賽馬會無關聯／未獲認可。";
