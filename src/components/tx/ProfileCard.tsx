import { useEffect, useState } from "react";

import { supabase } from "@/integrations/supabase/client";
import { MEMBER_AVATARS, avatarById, validDisplayName } from "@/lib/member-avatars";

import { Card } from "./ui";

/** 會員公開名稱同馬匹頭像；只可揀系統提供嘅12個頭像。 */
export function ProfileCard() {
  const [userId, setUserId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<number | null>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    void supabase.auth.getUser().then(async ({ data }) => {
      const id = data.user?.id;
      if (!id) return;
      setUserId(id);
      const { data: p } = await supabase
        .from("profiles")
        .select("display_name,avatar_id")
        .eq("user_id", id)
        .maybeSingle();
      if (p) {
        setName(p.display_name);
        setAvatar(p.avatar_id);
      }
    });
  }, []);

  async function save() {
    if (!userId || avatar == null) return;
    const clean = validDisplayName(name);
    if (!clean) {
      setStatus("error");
      setMessage("名稱要有1至20個字，而且唔可以有 @");
      return;
    }
    setStatus("saving");
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: clean, avatar_id: avatar })
      .eq("user_id", userId);
    if (error) {
      setStatus("error");
      setMessage("儲存唔到，請稍後再試");
      return;
    }
    setName(clean);
    setStatus("saved");
    setMessage("已儲存，留言會用新名稱同頭像");
  }

  const current = avatarById(avatar);
  return (
    <Card title="公開名稱及頭像" en="Profile">
      <div className="grid gap-4 p-4">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-end gap-3">
          {current ? (
            <img src={current.url} alt={current.label} width={64} height={64} className="h-16 w-16 rounded-full ring-2 ring-gold" />
          ) : (
            <span className="h-16 w-16 rounded-full bg-paper" />
          )}
          <label className="grid min-w-0 gap-1 text-xs text-ink-3">
            顯示名稱（留言時其他人會見到）
            <input
              value={name}
              maxLength={20}
              onChange={(e) => {
                setName(e.target.value);
                setStatus("idle");
              }}
              className="min-w-0 rounded-[6px] border border-hairline bg-paper px-3 py-2 text-sm text-ink"
            />
          </label>
        </div>
        {(["male", "female"] as const).map((style) => (
          <div key={style} className="grid gap-2">
            <p className="text-xs text-ink-3">{style === "male" ? "型格系列" : "優雅系列"}</p>
            <div className="grid grid-cols-6 gap-2">
              {MEMBER_AVATARS.filter((a) => a.style === style).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  aria-label={a.label}
                  aria-pressed={avatar === a.id}
                  onClick={() => {
                    setAvatar(a.id);
                    setStatus("idle");
                  }}
                  className={`aspect-square overflow-hidden rounded-full transition ${avatar === a.id ? "ring-3 ring-gold" : "ring-1 ring-hairline opacity-80 hover:opacity-100"}`}
                >
                  <img src={a.url} alt="" loading="lazy" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        ))}
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <p className={`min-w-0 text-xs ${status === "error" ? "text-lose" : "text-ink-3"}`}>{message}</p>
          <button
            type="button"
            disabled={!userId || status === "saving"}
            onClick={() => void save()}
            className="rounded-full bg-deep px-5 py-2 text-sm font-bold text-gold-strong disabled:opacity-50"
          >
            {status === "saving" ? "儲存中…" : "儲存"}
          </button>
        </div>
      </div>
    </Card>
  );
}
