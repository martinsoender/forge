import { Profile } from "./Profile";
import { SignIn } from "../../components/layout/Workspace";
import { createResource, createSignal, Show, onCleanup } from "solid-js";

export function Hanko(props: { url: string }) {
  const [profile, setProfile] = createSignal(false);
  const [failed, setFailed] = createSignal(false);
  const [client] = createResource(async () => {
    const { register } = await import("@teamhanko/hanko-elements");
    const { hanko } = await register(props.url);
    setProfile((await hanko.validateSession()).is_valid);
    return hanko;
  });
  function elements() {
    const hanko = client()!;
    const [account, { refetch }] = createResource(profile, async () => {
      try {
        const user = await hanko.getCurrentUser();
        return {
          id: user.user_id,
          email: user.emails?.find((e) => e.is_primary)?.address,
          name: user.name,
        };
      } catch {
        return undefined;
      }
    });
    const reset = () => {
      location.hash = "/";
      setFailed(false);
      setProfile(false);
    };
    const clean = [
      hanko.onSessionCreated(() => {
        if (profile()) void refetch();
        else setProfile(true);
      }),
      hanko.onSessionExpired(reset),
      hanko.onUserLoggedOut(reset),
    ];
    onCleanup(() => clean.forEach((off) => off()));
    return (
      <Show when={profile()} fallback={<SignIn>{document.createElement("hanko-auth")}</SignIn>}>
        <Show
          when={!account.loading}
          fallback={
            <SignIn>
              <p role="status">Loading account…</p>
            </SignIn>
          }
        >
          <Profile hanko={hanko} account={account()}>
            <button
              onClick={async () => {
                try {
                  await hanko.logout();
                  reset();
                } catch {
                  setFailed(true);
                }
              }}
            >
              Sign out
            </button>
            {failed() && <p role="alert">Sign out failed. Try again.</p>}
          </Profile>
        </Show>
      </Show>
    );
  }
  return (
    <Show
      when={!client.error}
      fallback={
        <SignIn>
          <p role="alert">Couldn’t load sign-in.</p>
          <button onClick={() => location.reload()}>Retry</button>
        </SignIn>
      }
    >
      <Show
        when={client()}
        fallback={
          <SignIn>
            <p role="status">Loading account…</p>
          </SignIn>
        }
      >
        {(_client) => elements()}
      </Show>
    </Show>
  );
}
