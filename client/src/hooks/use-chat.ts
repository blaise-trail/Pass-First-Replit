import { useMutation } from "@tanstack/react-query";
import { api, type ChatRequest } from "@shared/routes";

export function useSocraticChat() {
  return useMutation({
    mutationFn: async (data: ChatRequest) => {
      const validated = api.chat.socratic.input.parse(data);
      const res = await fetch(api.chat.socratic.path, {
        method: api.chat.socratic.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
      });
      if (!res.ok) throw new Error("Failed to send message");
      return api.chat.socratic.responses[200].parse(await res.json());
    },
  });
}
