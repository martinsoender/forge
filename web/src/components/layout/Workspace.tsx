import { createSignal, onCleanup, Show, type ParentProps } from "solid-js";
import { House, Menu, ChevronRight, UserRound, X } from "lucide-solid";
import { Projects, createProjectsTable } from "../../features/home/Projects";

export function Logo() {
  return (
    <svg class="mark" aria-label="Forge" role="img" viewBox="0 0 48 48" fill="currentColor">
      <path d="M5 5h40L35 15H5zM5 19h27L22 29H5zM5 33h14L5 47z" />
    </svg>
  );
}

export function SignIn(props: ParentProps) {
  return (
    <main class="auth">
      <section class="panel">
        <Logo />
        {props.children}
      </section>
    </main>
  );
}

export function Workspace(
  props: ParentProps<{ email?: string; name?: string; avatar?: string; preview?: boolean }>,
) {
  const table = createProjectsTable();
  const [profile, setProfile] = createSignal(location.hash === "#/profile");
  let drawer!: HTMLDialogElement;
  let title!: HTMLHeadingElement;
  function navigate() {
    drawer.close();
    setProfile(location.hash === "#/profile");
    title.focus();
  }
  window.addEventListener("hashchange", navigate);
  onCleanup(() => window.removeEventListener("hashchange", navigate));
  function Navigation() {
    return (
      <nav aria-label="Main">
        <div class="brand">
          <Logo />
          Forge
          <button class="mobile" aria-label="Close navigation" onClick={() => drawer.close()}>
            <X size={18} />
          </button>
        </div>
        <a href="#/" aria-current={!profile() ? "page" : undefined} onClick={() => drawer.close()}>
          <House size={16} />
          Home
        </a>
        <a
          class="account"
          href="#/profile"
          aria-current={profile() ? "page" : undefined}
          onClick={() => drawer.close()}
        >
          <Avatar name={props.name || props.email} src={props.avatar} />
          <span class="truncate">
            {props.name || "My profile"}
            <small class="block truncate">{props.email || "Account settings"}</small>
          </span>
          <ChevronRight class="ml-auto shrink-0" size={16} />
        </a>
      </nav>
    );
  }
  return (
    <div class="workspace">
      <aside>
        <Navigation />
      </aside>
      <dialog
        ref={(el) => {
          drawer = el;
        }}
        aria-label="Navigation"
      >
        <Navigation />
      </dialog>
      <main>
        <header>
          <button class="mobile" aria-label="Open navigation" onClick={() => drawer.showModal()}>
            <Menu size={18} />
          </button>
          <h1
            ref={(el) => {
              title = el;
            }}
            tabindex="-1"
          >
            {profile() ? "Profile" : "Home"}
          </h1>
        </header>
        <div class="content" classList={{ home: !profile() }}>
          {props.preview && <p class="mb-6 text-xs">Local preview · No account changes</p>}
          <Show when={profile()} fallback={<Projects table={table} />}>
            {props.children}
          </Show>
        </div>
      </main>
    </div>
  );
}

export function Avatar(props: { name?: string; src?: string }) {
  return (
    <span class="avatar" aria-hidden="true">
      {props.src ? (
        <img src={props.src} alt="" />
      ) : (
        props.name?.charAt(0).toUpperCase() || <UserRound size={16} />
      )}
    </span>
  );
}
