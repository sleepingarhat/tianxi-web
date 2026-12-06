import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Bell } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { useAuthState } from '@/lib/useAuthState';
import { listNotifications, markNotificationsRead } from '@/lib/watchlist.functions';

function dialogueRoot(payload: unknown): string | null {
  const p = payload as { rootId?: unknown } | null;
  return p && typeof p.rootId === 'string' ? p.rootId : null;
}

export function WatchNotificationsBell() {
  const auth = useAuthState();
  const client = useQueryClient();
  const fn = useServerFn(listNotifications);
  const mark = useServerFn(markNotificationsRead);
  const q = useQuery({
    queryKey: ['watch-notifications', auth.userId],
    enabled: !!auth.userId,
    queryFn: () => fn({ data: { limit: 50 } }),
    staleTime: 60000,
  });
  const unread = q.data?.filter((r) => !r.read_at).length ?? 0;
  const read = (id: number) => {
    void mark({ data: { ids: [id] } }).then(() =>
      client.invalidateQueries({ queryKey: ['watch-notifications', auth.userId] }),
    );
  };
  return (
    <details className="relative">
      <summary
        aria-label={`通知，${unread}項未讀`}
        className="relative grid h-8 w-8 cursor-pointer list-none place-items-center"
      >
        <Bell size={18} />
        {unread > 0 ? <span className="absolute -right-1 -top-1 text-[11px] text-gold-strong">{unread}</span> : null}
      </summary>
      <div className="fixed right-3 top-16 z-50 w-[min(18rem,calc(100vw-1.5rem))] rounded-md border border-hairline bg-paper p-3 text-ink shadow-sm lg:absolute lg:right-0 lg:top-10 lg:w-60">
        {q.data?.slice(0, 5).map((r) => {
          const root = r.event_type === 'dialogue_reply' ? dialogueRoot(r.payload) : null;
          const cls = `block border-b border-hairline py-2 text-xs ${r.read_at ? 'text-ink-3' : 'font-bold'}`;
          return root ? (
            <Link key={r.id} to="/dialogue/$postId" params={{ postId: root }} className={cls} onClick={() => read(r.id)}>
              {r.title}
            </Link>
          ) : (
            <p key={r.id} className={cls}>{r.title}</p>
          );
        })}
        {!q.data?.length ? <p className="text-xs text-ink-3">暫時未有通知</p> : null}
        <Link to="/my-horses" className="mt-2 block text-xs font-bold text-gold">查看愛駒動態</Link>
      </div>
    </details>
  );
}
