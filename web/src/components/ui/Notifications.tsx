import { Toast, toaster } from "@kobalte/core/toast";
import { CircleCheck, CircleAlert, X } from "lucide-solid";

let latest: number | undefined;

export function notify(message: string, kind: "success" | "error" = "success") {
  if (latest !== undefined) toaster.dismiss(latest);
  latest = toaster.show((props) => (
    <Toast toastId={props.toastId} class="notice" priority={kind === "error" ? "high" : "low"}>
      {kind === "error" ? (
        <CircleAlert size={18} color="var(--error)" />
      ) : (
        <CircleCheck size={18} color="var(--primary)" />
      )}
      <Toast.Title>{message}</Toast.Title>
      <Toast.CloseButton aria-label="Dismiss notification">
        <X size={15} />
      </Toast.CloseButton>
    </Toast>
  ));
}

export function Notifications() {
  return (
    <Toast.Region duration={3200}>
      <Toast.List class="notices" />
    </Toast.Region>
  );
}
