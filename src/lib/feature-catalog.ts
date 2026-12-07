// 可安全入 browser 嘅共用型別同標籤；完整目錄及重要度只由 feature-catalog.server.ts 提供。
export type FeatureStatus = "adopted" | "pending" | "never";

export type FeatureGroup =
  | "elo"
  | "form"
  | "condition"
  | "pairing"
  | "pace"
  | "sectional"
  | "class"
  | "pedigree"
  | "gear"
  | "comment"
  | "layoff"
  | "market";

export const GROUP_LABEL: Record<FeatureGroup, string> = {
  elo: "天喜ELO 三軸",
  form: "近況往績",
  condition: "距離／場地／檔位",
  pairing: "騎練配合",
  pace: "步速走位",
  sectional: "分段時間",
  class: "班次變化",
  pedigree: "血統",
  gear: "配備變化",
  comment: "賽事評語",
  layoff: "休賽復出",
  market: "市場盤口",
};

export const SOURCE_LABEL: Record<string, string> = {
  result: "歷史賽果",
  card: "排位表",
  sectional: "分段時間表",
  pedigree: "血統資料",
  comment: "賽事評語",
  odds: "即時賠率",
  elo: "天喜ELO 計算",
};

export type FeatureRow = {
  id: string;
  zh: string;
  note: string;
  group: FeatureGroup;
  source: keyof typeof SOURCE_LABEL;
  status: FeatureStatus;
  gain?: number;
  reason?: string;
};

export type FeatureStats = {
  total: number;
  adopted: number;
  pending: number;
  never: number;
  maxGain: number;
};

export type FeatureCatalogPayload = {
  rows: FeatureRow[];
  stats: FeatureStats;
};

export const STATUS_LABEL: Record<FeatureStatus, string> = {
  adopted: "已採用",
  pending: "未採用",
  never: "永不採用",
};
