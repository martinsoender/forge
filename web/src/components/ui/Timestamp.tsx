import { createSignal } from "solid-js";
import { Tooltip } from "@kobalte/core/tooltip";
import { formatDateTime } from "../../dateTime";
export function Timestamp(props: { iso: string; format: string; zone: string }) {
  const [open, setOpen] = createSignal(false);
  const date = () => new Date(props.iso);
  return (
    <Tooltip
      open={open()}
      onOpenChange={setOpen}
      openDelay={150}
      closeDelay={60}
      gutter={6}
      placement="top"
    >
      <Tooltip.Trigger
        class="stamp"
        onClick={(e) => {
          e.currentTarget.focus({ preventScroll: true });
          // Kobalte closes the tooltip at the end of its click handler.
          queueMicrotask(() => setOpen(true));
        }}
        onBlur={() => setOpen(false)}
      >
        <time datetime={props.iso}>{formatDateTime(date(), props.format, props.zone, "cell")}</time>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content class="stamp-detail">
          <span>Local · {props.zone}</span>
          <strong>{formatDateTime(date(), props.format, props.zone, "full")}</strong>
          <span>UTC</span>
          <strong>{formatDateTime(date(), props.format, "UTC", "full")}</strong>
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip>
  );
}
