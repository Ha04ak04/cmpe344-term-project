import { mock } from "../mock/service";
import { ServiceError, type CityApi } from "./contract";

export const mockMode = import.meta.env.VITE_USE_MOCK_API !== "false";
const base = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");
let expired = () => {};
export function onSessionExpired(callback: () => void) {
  expired = callback;
}
async function request<T>(
  path: string,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(base + "/api/workspace/" + path, {
    method,
    signal,
    credentials: "include",
    headers:
      body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith("auth/")) expired();
    const error = (await response.json().catch(() => null)) as {
      error?: string;
      message?: string;
    } | null;
    throw new ServiceError(
      response.status,
      error?.message ??
        error?.error ??
        "Request failed (" + response.status + ").",
    );
  }
  return response.status === 204
    ? (undefined as T)
    : (response.json() as Promise<T>);
}
const write = <T>(key: string, body: unknown, id?: number) =>
  request<T>(
    id === undefined ? key : key + "/" + id,
    id === undefined ? "POST" : "PATCH",
    body,
  );
const analytics = <T>(key: string, signal?: AbortSignal) =>
  request<T>("analytics/" + key, "GET", undefined, signal);
const http: CityApi = {
  async me(signal) {
    try {
      return await request("auth/me", "GET", undefined, signal);
    } catch (error) {
      if (error instanceof ServiceError && error.status === 401) return null;
      throw error;
    }
  },
  login: (input) => request("auth/login", "POST", input),
  register: (input) => request("auth/register", "POST", input),
  logout: () => request("auth/logout", "POST"),
  list: (key, options) => request(key, "GET", undefined, options?.signal),
  get: (key, id, signal) => request(key + "/" + id, "GET", undefined, signal),
  profile: (input) => request("auth/me", "PATCH", input),
  createAccount: (input) => write("users", input),
  updateAccount: (id, input) => write("users", input, id),
  updateSubtype: (key, id, input) => write(key, input, id),
  saveCategory: (input, id) => write("categories", input, id),
  saveComplaint: (input, id) => write("complaints", input, id),
  saveRepair: (input, id) => write("repairs", input, id),
  remove: (key, id) => request(key + "/" + id, "DELETE"),
  complaintRepairs: (id, signal) =>
    request("complaints/" + id + "/repairs", "GET", undefined, signal),
  overview: (signal) => analytics("overview", signal),
  complaintsPerCategory: (signal) =>
    analytics("complaints-per-category", signal),
  complaintsByStatus: (signal) => analytics("complaints-by-status", signal),
  completedRepairsPerWorker: (signal) =>
    analytics("completed-repairs-per-worker", signal),
  workersAboveAverage: (signal) => analytics("workers-above-average", signal),
  complaintsPerEmployee: (signal) =>
    analytics("complaints-per-employee", signal),
  complaintsPerCitizen: (signal) => analytics("complaints-per-citizen", signal),
  workersWithOpenRepairs: (threshold, signal) =>
    analytics("workers-with-open-repairs?threshold=" + threshold, signal),
};
export const api = mockMode ? mock : http;
