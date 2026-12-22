import { createResource } from "solid-js";
import { render } from "solid-js/web";
import { checkHealth } from "./health";
import "./style.css";

function Forge() {
  const [status, { refetch }] = createResource(checkHealth);
  return (
    <main class="mx-auto max-w-2xl px-6 py-16">
      <h1 class="text-lg font-semibold">Forge</h1>
      <section class="mt-5 flex items-center justify-between gap-4 border-y py-4">
        <div>
          <h2 class="font-medium">Application server</h2>
          <p role="status">{status.loading ? "Checking…" : status.error ? "Could not reach the API" : status()}</p>
        </div>
        <button disabled={status.loading} onClick={() => void refetch()}>Check again</button>
      </section>
    </main>
  );
}

render(Forge, document.getElementById("root")!);
