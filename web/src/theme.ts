import { notify } from "./components/ui/Notifications";
import { createSignal } from "solid-js";
const system = matchMedia("(prefers-color-scheme: dark)");
const [systemDark, setSystemDark] = createSignal(system.matches);
system.addEventListener("change", (e) => setSystemDark(e.matches));
const [theme, setTheme] = createSignal(localStorage.getItem("forge-theme") || "system");
export { theme };
export const dark = () => (theme() === "system" ? systemDark() : theme() === "dark");
export function applyTheme(value: string) {
  try {
    if (value === "system") localStorage.removeItem("forge-theme");
    else localStorage.setItem("forge-theme", value);
  } catch {
    notify("Couldn’t save theme.", "error");
    return false;
  }
  document.documentElement.style.colorScheme = value === "system" ? "" : value;
  setTheme(value);
  notify(
    value === "system"
      ? "Using system theme"
      : value === "dark"
        ? "Dark theme applied"
        : "Light theme applied",
  );
  return true;
}
