import { Notifications } from "./components/ui/Notifications";
import { dark, applyTheme } from "./theme";
import { SignIn } from "./components/layout/Workspace";
import { render } from "solid-js/web";
import { lazy } from "solid-js";
import { Moon, Sun } from "lucide-solid";
import "@fontsource-variable/geist/index.css";
import "./style.css";
import { Health } from "./HealthPage";
import { Hanko } from "./features/auth/Hanko";

function Auth() {
  const url = import.meta.env.VITE_HANKO_API_URL;
  const Preview =
    import.meta.env.DEV && !url ? lazy(() => import("./features/auth/Preview")) : null;
  return (
    <>
      <Notifications />
      <button
        class="theme"
        aria-label={dark() ? "Use light theme" : "Use dark theme"}
        onClick={() => applyTheme(dark() ? "light" : "dark")}
      >
        {dark() ? <Sun size={18} /> : <Moon size={18} />}
      </button>
      {url ? (
        <Hanko url={url} />
      ) : Preview ? (
        <Preview />
      ) : (
        <SignIn>
          <h1>Sign-in unavailable</h1>
          <p>Authentication hasn’t been configured for this installation.</p>
        </SignIn>
      )}
    </>
  );
}
render(
  () => (location.pathname === "/health" ? <Health /> : <Auth />),
  document.getElementById("root")!,
);
