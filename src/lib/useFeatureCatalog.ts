import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getFeatureCatalog } from "./feature-catalog.functions";
import { useAuthState } from "./useAuthState";

/** 按網站帳戶隔離快取；登出或未登入唔會呼叫受保護目錄。 */
export function useFeatureCatalog() {
  const { userId } = useAuthState();
  const fn = useServerFn(getFeatureCatalog);
  return useQuery({
    queryKey: ["feature-catalog", userId],
    queryFn: () => fn(),
    enabled: !!userId,
    staleTime: 60_000,
    retry: false,
  });
}
