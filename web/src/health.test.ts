import { afterEach, expect, it, vi } from "vitest";
import { checkHealth } from "./health";
afterEach(() => {
  vi.unstubAllGlobals();
});
it("accepts a healthy API", async () => {
  vi.stubGlobal("fetch", async () => new Response("ok"));
  await expect(checkHealth()).resolves.toBe("Connected");
});
it("rejects an HTML fallback", async () => {
  vi.stubGlobal("fetch", async () => new Response("<html></html>"));
  await expect(checkHealth()).rejects.toThrow("API unavailable");
});
