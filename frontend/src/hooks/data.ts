import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "../services/api";
import { errorMessage } from "../lib/format";
import type { Entity, Resource } from "../types/model";
export const sessionKey = ["session"] as const;
export const useSession = () =>
  useQuery({
    queryKey: sessionKey,
    queryFn: ({ signal }) => api.me(signal),
    staleTime: Infinity,
    retry: false,
  });
export const useList = <K extends Resource>(key: K) =>
  useQuery({
    queryKey: ["data", key],
    queryFn: ({ signal }) =>
      api.list(key, { signal }).then((result) => result.items),
  });
export const useRecord = <K extends Entity>(key: K, id: number) =>
  useQuery({
    queryKey: ["record", key, id],
    queryFn: ({ signal }) => api.get(key, id, signal),
    retry: false,
  });
export function useWrite<T, V>(
  operation: (value: V) => Promise<T>,
  message: string,
  onSuccess?: (value: T) => void,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: operation,
    onSuccess: async (value) => {
      await client.invalidateQueries({
        predicate: (q) => q.queryKey[0] !== "session",
      });
      toast.success(message);
      onSuccess?.(value);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}
