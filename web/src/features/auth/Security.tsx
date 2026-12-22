import { createSignal, For, Show, onCleanup } from "solid-js";
import type { Hanko, Session, State, Action, SessionDeleteInputs } from "@teamhanko/hanko-elements";
import { Timestamp } from "../../components/ui/Timestamp";
import { storedFormat, storedZone } from "../../dateTime";
import { notify } from "../../components/ui/Notifications";

const sample: Session[] = [
  {
    id: "desktop",
    current: true,
    user_agent: "Chrome on macOS",
    ip_address: "192.0.2.10",
    created_at: "2026-12-15T08:24:15Z",
    last_used: "2026-12-21T02:15:37Z",
  },
  {
    id: "mobile",
    current: false,
    user_agent: "Safari on iOS",
    ip_address: "192.0.2.26",
    created_at: "2026-12-12T13:12:28Z",
    last_used: "2026-12-20T14:37:56Z",
  },
];

function profileElement() {
  const element = document.createElement("hanko-profile");
  // Scope the section layout to Hanko's shadow tree. Leave the native sessions
  // available unless the SDK has supplied rows for the replacement table.
  if (element.shadowRoot) {
    const styles = new CSSStyleSheet();
    styles.replaceSync(`
 [part~="headline1"] ~ [part~="headline1"]{
   margin-top:24px;padding-top:24px;border-top:1px solid var(--border)
 }
 :host([data-session-table]) [part~="headline1"]:has(+ [part~="paragraph"] input[name="session-edit-dropdown"]),
 :host([data-session-table]) [part~="paragraph"]:has(input[name="session-edit-dropdown"]){display:none}
 `);
    element.shadowRoot.adoptedStyleSheets = [...element.shadowRoot.adoptedStyleSheets, styles];
  }
  return element;
}

export function Security(props: { hanko?: Hanko; preview?: boolean }) {
  const format = storedFormat();
  const zone = storedZone() ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [state, setState] = createSignal<State<"profile_init">>();
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal(false);
  const sessions = () => (props.preview ? sample : state()?.payload?.sessions);
  const element = props.preview ? null : profileElement();
  if (props.hanko) {
    onCleanup(
      props.hanko.onAfterStateChange(({ state: next }) => {
        setState(next.name === "profile_init" ? next : undefined);
        element?.toggleAttribute(
          "data-session-table",
          next.name === "profile_init" && !!next.payload?.sessions?.length,
        );
      }),
    );
  }
  // Hanko 3.2 infers never for optional action inputs in ActionMap.
  const deleteAction = () =>
    state()?.actions.session_delete as Action<SessionDeleteInputs> | undefined;
  function allowed(session: Session) {
    const action = deleteAction();
    return (
      !session.current &&
      action?.enabled &&
      action.inputs.session_id?.allowed_values?.some((v) => v.value === session.id)
    );
  }
  async function revoke(session: Session) {
    const action = deleteAction();
    if (
      !action ||
      !allowed(session) ||
      busy() ||
      !confirm("Sign out this device? It will need to sign in again.")
    )
      return;
    setBusy(true);
    setError(false);
    try {
      const next = await action.run({ session_id: session.id });
      if (
        next.name !== "profile_init" ||
        next.error ||
        next.payload?.sessions?.some((s) => s.id === session.id)
      )
        setError(true);
      else notify("Session revoked");
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div class="security">
      <Show when={props.preview} fallback={element}>
        <For each={["Password", "Passkeys", "Security keys", "Authenticator app"]}>
          {(title) => (
            <section>
              <h2>{title}</h2>
              <p>Manage with a live Hanko account.</p>
            </section>
          )}
        </For>
      </Show>
      <Show when={sessions()}>
        <section class="sessions">
          <h2>Sessions</h2>
          <Show when={sessions()?.length} fallback={<p>No active sessions.</p>}>
            <div class="grid-scroll" role="region" aria-label="Session details" tabindex="0">
              <table aria-label="Sessions">
                <thead>
                  <tr>
                    <th>Device</th>
                    <th>Last seen</th>
                    <th>Created</th>
                    <th class="sr-only">Action</th>
                  </tr>
                </thead>
                <tbody>
                  <For each={sessions()}>
                    {(session) => (
                      <tr>
                        <td>
                          {session.user_agent || "Unknown device"}{" "}
                          {session.current && <strong>Current</strong>}
                          <small>{session.ip_address}</small>
                        </td>
                        <For each={[session.last_used, session.created_at]}>
                          {(date) => (
                            <td>
                              <Timestamp iso={date} format={format} zone={zone} />
                            </td>
                          )}
                        </For>
                        <td>
                          <Show when={allowed(session)}>
                            <button
                              class="revoke"
                              disabled={busy()}
                              onClick={() => void revoke(session)}
                            >
                              Revoke
                            </button>
                          </Show>
                        </td>
                      </tr>
                    )}
                  </For>
                </tbody>
              </table>
            </div>
            {error() && <p role="alert">Couldn’t revoke session. Reload and try again.</p>}
          </Show>
        </section>
      </Show>
    </div>
  );
}
