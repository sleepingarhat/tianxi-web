import a01 from "@/assets/avatars/horse-avatar-01.webp.asset.json";
import a02 from "@/assets/avatars/horse-avatar-02.webp.asset.json";
import a03 from "@/assets/avatars/horse-avatar-03.webp.asset.json";
import a04 from "@/assets/avatars/horse-avatar-04.webp.asset.json";
import a05 from "@/assets/avatars/horse-avatar-05.webp.asset.json";
import a06 from "@/assets/avatars/horse-avatar-06.webp.asset.json";
import a07 from "@/assets/avatars/horse-avatar-07.webp.asset.json";
import a08 from "@/assets/avatars/horse-avatar-08.webp.asset.json";
import a09 from "@/assets/avatars/horse-avatar-09.webp.asset.json";
import a10 from "@/assets/avatars/horse-avatar-10.webp.asset.json";
import a11 from "@/assets/avatars/horse-avatar-11.webp.asset.json";
import a12 from "@/assets/avatars/horse-avatar-12.webp.asset.json";

export type MemberAvatar = { id: number; url: string; label: string; style: "male" | "female" };

/** 系統提供嘅12個馬匹頭像：1–6 男仔風格、7–12 女仔風格。唔接受用戶上載。 */
export const MEMBER_AVATARS: MemberAvatar[] = [
  { id: 1, url: a01.url, label: "綠帽栗色", style: "male" },
  { id: 2, url: a02.url, label: "金帽黑駒", style: "male" },
  { id: 3, url: a03.url, label: "紅衫灰馬", style: "male" },
  { id: 4, url: a04.url, label: "藍領紳士", style: "male" },
  { id: 5, url: a05.url, label: "金菱棕駒", style: "male" },
  { id: 6, url: a06.url, label: "高帽紳士", style: "male" },
  { id: 7, url: a07.url, label: "粉紅小花", style: "female" },
  { id: 8, url: a08.url, label: "金辮栗女", style: "female" },
  { id: 9, url: a09.url, label: "紫衫耳環", style: "female" },
  { id: 10, url: a10.url, label: "青帽金鬃", style: "female" },
  { id: 11, url: a11.url, label: "紅玫瑰黑駒", style: "female" },
  { id: 12, url: a12.url, label: "星星花斑", style: "female" },
];

export function avatarById(id: unknown): MemberAvatar | null {
  return MEMBER_AVATARS.find((a) => a.id === id) ?? null;
}

/** 顯示名稱規則同資料庫一致：1–20字、不可含 @。 */
export function validDisplayName(raw: string): string | null {
  const name = raw.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if ([...name].length < 1 || [...name].length > 20 || name.includes("@")) return null;
  return name;
}
