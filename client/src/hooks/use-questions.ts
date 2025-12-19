import { useQuery } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";

export function useQuestions(section?: string) {
  return useQuery({
    queryKey: [api.questions.list.path, section],
    queryFn: async () => {
      let url = api.questions.list.path;
      if (section) {
        url += `?section=${encodeURIComponent(section)}`;
      }
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch questions");
      return api.questions.list.responses[200].parse(await res.json());
    },
  });
}

export function useQuestion(id: number) {
  return useQuery({
    queryKey: [api.questions.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.questions.get.path, { id });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch question");
      return api.questions.get.responses[200].parse(await res.json());
    },
  });
}
