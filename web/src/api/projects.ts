import createClient from "openapi-fetch";
import type { paths } from "./schema";
const api = createClient<paths>();

export async function listProjects(account: string, signal: AbortSignal) {
  const { data, response } = await api.GET("/api/users/{account}/projects", {
    params: { path: { account } },
    signal,
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
  });
  if (!data) {
    if (response.status === 401) throw new Error("Your session expired. Sign in again.");
    if (response.status === 403) throw new Error("You don’t have access to these projects.");
    throw new Error("Project access is unavailable. Try again.");
  }
  return data;
}
