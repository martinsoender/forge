import { Profile } from "./Profile";
import { SignIn } from "../../components/layout/Workspace";
import { createSignal, Show } from "solid-js";
import { ArrowRight, ArrowLeft } from "lucide-solid";

export default function Preview() {
  const [signup, setSignup] = createSignal(false);
  const [step, setStep] = createSignal<"email" | "code" | "profile">("email");
  const [email, setEmail] = createSignal("");
  const [error, setError] = createSignal("");
  function go(next: ReturnType<typeof step>) {
    setError("");
    setStep(next);
    document.querySelector<HTMLElement>(".panel input, .panel button")?.focus();
  }
  return (
    <>
      <Show when={step() !== "profile"}>
        <SignIn>
          <Show when={step() === "email"}>
            <h1>{signup() ? "Create your account" : "Sign in to Forge"}</h1>
            <p>Enter your email to receive a one-time code.</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                go("code");
              }}
            >
              <label for="email">Email address</label>
              <input
                id="email"
                type="email"
                autocomplete="email"
                placeholder="you@company.com"
                required
                value={email()}
                onInput={(e) => setEmail(e.currentTarget.value)}
              />
              <button>
                Continue <ArrowRight size={16} />
              </button>
            </form>
            <p>
              {signup() ? "Already have an account? " : "New to Forge? "}
              <button
                class="link"
                onClick={() => {
                  setSignup(!signup());
                  go("email");
                }}
              >
                {signup() ? "Sign in" : "Create an account"}
              </button>
            </p>
          </Show>
          <Show when={step() === "code"}>
            <h1>Check your email</h1>
            <p class="mb-4 wrap-anywhere">{email()}</p>
            <p>
              Use preview code <strong>123456</strong>. No email was sent.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (new FormData(e.currentTarget).get("code") !== "123456") {
                  setError("Incorrect code. Try again.");
                  return;
                }
                go("profile");
              }}
            >
              <label for="code">Verification code</label>
              <input
                name="code"
                id="code"
                inputmode="numeric"
                autocomplete="one-time-code"
                maxlength="6"
                required
                placeholder="000000"
                aria-invalid={!!error()}
                onInput={() => setError("")}
              />
              {error() && <span role="alert">{error()}</span>}
              <button>{signup() ? "Create account" : "Sign in"}</button>
            </form>
            <button class="link" onClick={() => go("email")}>
              <ArrowLeft size={14} /> Change email
            </button>
          </Show>
        </SignIn>
        <footer>Local preview · No data is sent</footer>
      </Show>
      <Show when={step() === "profile"}>
        <Profile preview account={{ id: "preview:" + email(), email: email() }}>
          <button
            onClick={() => {
              location.hash = "/";
              setEmail("");
              setSignup(false);
              go("email");
            }}
          >
            Sign out
          </button>
        </Profile>
      </Show>
    </>
  );
}
