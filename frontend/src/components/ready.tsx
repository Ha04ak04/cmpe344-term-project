import type { ReactNode } from "react";
import { Loading, Problem } from "./shared";
type Query<T> = {
  data: T | undefined;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => unknown;
};
type Values<Q extends readonly Query<unknown>[]> = {
  [K in keyof Q]: NonNullable<Q[K]["data"]>;
};
export function Ready<const Q extends readonly Query<unknown>[]>({
  queries,
  children,
}: {
  queries: Q;
  children: (...data: Values<Q>) => ReactNode;
}) {
  const failure = queries.find((q) => q.isError);
  if (failure)
    return (
      <Problem error={failure.error} retry={() => void failure.refetch()} />
    );
  if (queries.some((q) => q.isPending || q.data === undefined))
    return <Loading />;
  return children(...(queries.map((q) => q.data) as Values<Q>));
}
