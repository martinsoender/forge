import { Security } from "./Security";
import type { Hanko } from "@teamhanko/hanko-elements";
import { formatDateTime, storedZone, storedFormat } from "../../dateTime";
import { TimeZonePicker } from "./TimeZonePicker";
import { notify } from "../../components/ui/Notifications";
import { Workspace, Avatar } from "../../components/layout/Workspace";
import { thumbnail } from "./avatar";
import { Tabs } from "@kobalte/core/tabs";
import { UserRound, Shield } from "lucide-solid";
import { onCleanup, createMemo, createSignal, Show, type ParentProps } from "solid-js";
import { theme, applyTheme } from "../../theme";

type Account = { id: string; email?: string; name?: string };
function identity(account: Account) {
  const key = "forge-name:" + account.id;
  const photoKey = "forge-avatar:" + account.id;
  const [name, setName] = createSignal(localStorage.getItem(key) ?? account.name ?? "");
  const [avatar, setAvatar] = createSignal(localStorage.getItem(photoKey) ?? "");
  return {
    name,
    avatar,
    email: account.email,
    saveName(value: string) {
      localStorage.setItem(key, value);
      setName(value);
    },
    saveAvatar(value: string) {
      if (value) localStorage.setItem(photoKey, value);
      else localStorage.removeItem(photoKey);
      setAvatar(value);
    },
  };
}
function General(props: { account: ReturnType<typeof identity> }) {
  const [name, setName] = createSignal(props.account.name());
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal("");
  let picker!: HTMLInputElement;
  async function changePhoto(file?: File) {
    setError("");
    setBusy(true);
    try {
      props.account.saveAvatar(file ? await thumbnail(file) : "");
      notify(file ? "Avatar updated" : "Avatar removed");
    } catch {
      setError(
        "Couldn’t save avatar. Choose a valid PNG, JPEG or WebP up to 5 MB and check browser storage.",
      );
    } finally {
      setBusy(false);
    }
  }
  const [message, setMessage] = createSignal("");
  const [format, setFormat] = createSignal(storedFormat());
  const [zone, setZone] = createSignal(storedZone());
  const [now, setNow] = createSignal(new Date());
  const timer = setInterval(() => setNow(new Date()), 10000);
  onCleanup(() => clearInterval(timer));
  return (
    <>
      <h2>Personal information</h2>
      <div class="photo">
        <Avatar src={props.account.avatar()} name={props.account.name() || props.account.email} />
        <div>
          <input
            hidden
            ref={(el) => {
              picker = el;
            }}
            type="file"
            aria-label="Avatar image"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const file = e.currentTarget.files?.[0];
              e.currentTarget.value = "";
              if (file) void changePhoto(file);
            }}
          />
          <button disabled={busy()} onClick={() => picker.click()}>
            {busy() ? "Saving…" : props.account.avatar() ? "Change avatar" : "Upload avatar"}
          </button>
          <Show when={props.account.avatar()}>
            <button disabled={busy()} onClick={() => void changePhoto()}>
              Remove
            </button>
          </Show>
          <small class="block mt-1">PNG, JPEG or WebP · Up to 5 MB</small>
        </div>
      </div>
      {error() && <p role="alert">{error()}</p>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const value = name().trim();
          try {
            props.account.saveName(value);
          } catch {
            setMessage("Couldn’t save name. Check browser storage.");
            return;
          }
          setName(value);
          setMessage("");
          notify(value ? "Name updated" : "Name removed");
        }}
      >
        <label>
          Full name
          <input
            autocomplete="name"
            maxlength="120"
            placeholder="Your full name"
            value={name()}
            onInput={(e) => {
              setName(e.currentTarget.value);
              setMessage("");
            }}
          />
        </label>
        <label>
          Email
          <input
            type="email"
            readonly
            value={props.account.email ?? ""}
            placeholder="No primary email"
          />
        </label>
        <div class="flex items-center gap-3">
          <button disabled={props.account.name() === name().trim()}>Save name</button>
          {message() && <span role="alert">{message()}</span>}
        </div>
      </form>
      <h2>Preferences</h2>
      <p class="mb-5">Your name, avatar and preferences are saved in this browser.</p>
      <label>
        Date and time format
        <select
          value={format()}
          onChange={(e) => {
            try {
              localStorage.setItem("forge-datetime", e.currentTarget.value);
            } catch {
              e.currentTarget.value = format();
              notify("Couldn’t save date and time format.", "error");
              return;
            }
            setFormat(e.currentTarget.value);
            notify("Date and time format updated");
          }}
        >
          <option value="default">System default</option>
          <option value="12">MM/DD/YYYY · 12-hour</option>
          <option value="24">DD/MM/YYYY · 24-hour</option>
          <option value="iso">YYYY-MM-DD · 24-hour</option>
        </select>
      </label>
      <TimeZonePicker value={zone()} onChange={setZone} />
      <p class="mb-5 text-xs">
        <time datetime={now().toISOString()}>{formatDateTime(now(), format(), zone())}</time>
      </p>
      <label>
        Theme
        <select
          value={theme()}
          onChange={(e) => {
            if (!applyTheme(e.currentTarget.value)) e.currentTarget.value = theme();
          }}
        >
          <option value="system">System</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </label>
    </>
  );
}
export function Profile(
  props: ParentProps<{ account?: Account; preview?: boolean; hanko?: Hanko }>,
) {
  const user = createMemo(() => {
    const account = props.account;
    return account && identity(account);
  });
  return (
    <Workspace
      account={props.account?.id}
      name={user()?.name()}
      avatar={user()?.avatar()}
      email={user()?.email}
      preview={props.preview}
    >
      <Tabs class="settings" defaultValue="general">
        <Tabs.List aria-label="Profile settings">
          <Tabs.Trigger value="general">
            <UserRound size={16} />
            General
          </Tabs.Trigger>
          <Tabs.Trigger value="security">
            <Shield size={16} />
            Security
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="general">
          <Show when={user()} keyed fallback={<p>Account details unavailable.</p>}>
            {(account) => <General account={account} />}
          </Show>
        </Tabs.Content>
        <Tabs.Content value="security">
          <Security hanko={props.hanko} preview={props.preview} />
        </Tabs.Content>
        <div class="signout">{props.children}</div>
      </Tabs>
    </Workspace>
  );
}
