export async function checkHealth() {
  const response = await fetch("/api/health", {
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok || (await response.text()) !== "ok") throw new Error("API unavailable");
  return "Connected";
}
