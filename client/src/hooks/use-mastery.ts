import { useQuery } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";

export function useMastery(userId: number | undefined) {
  return useQuery({
    queryKey: [api.mastery.get.path, userId],
    queryFn: async () => {
      if (!userId) return null;
      const url = buildUrl(api.mastery.get.path, { userId });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch mastery stats");
      return api.mastery.get.responses[200].parse(await res.json());
    },
    enabled: !!userId,
  });
}
