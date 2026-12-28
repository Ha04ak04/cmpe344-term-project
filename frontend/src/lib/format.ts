import { format, parseISO } from "date-fns";
export const date = (value: string | null | undefined, detailed = false) =>
  value
    ? format(parseISO(value), detailed ? "dd MMM yyyy, HH:mm" : "dd MMM yyyy")
    : "—";
export const number = (value: number) =>
  new Intl.NumberFormat("en-CY").format(value);
export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong.";
