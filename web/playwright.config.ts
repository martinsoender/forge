import { defineConfig } from "@playwright/test";

// Keep CI independent of local Hanko settings and any running development server.
export default defineConfig({
  webServer: process.env.CI
    ? {
        command: "pnpm exec vite --host 127.0.0.1 --port 5198 --strictPort --bypass-lock",
        url: "http://127.0.0.1:5198",
        env: { VITE_HANKO_API_URL: "" },
        reuseExistingServer: false,
      }
    : undefined,
  use: {
    baseURL: process.env.CI
      ? "http://127.0.0.1:5198"
      : process.env.PREVIEW_URL || "http://localhost:5173",
  },
});
