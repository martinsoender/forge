import { Combobox } from "@kobalte/core/combobox";
import { ChevronDown } from "lucide-solid";
import { notify } from "../../components/ui/Notifications";

const key = "forge-timezone";
const system = "System default";
export function TimeZonePicker(props: { value?: string; onChange: (zone?: string) => void }) {
  const detected = new Intl.DateTimeFormat().resolvedOptions().timeZone;
  const options = [
    system,
    ...new Set([
      "UTC",
      ...Intl.supportedValuesOf("timeZone"),
      ...(props.value ? [props.value] : []),
    ]),
  ];
  function save(value: string | null) {
    if (!value || value === (props.value ?? system)) return;
    try {
      if (value === system) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      notify("Couldn’t save time zone.", "error");
      return;
    }
    props.onChange(value === system ? undefined : value);
    notify(value === system ? "Using system time zone" : "Time zone updated");
  }
  return (
    <Combobox<string>
      class="zone"
      options={options}
      value={props.value ?? system}
      onChange={save}
      defaultFilter={(zone, input) =>
        zone.toLowerCase().includes(input.trim().replaceAll(" ", "_").toLowerCase())
      }
      itemComponent={(p) => (
        <Combobox.Item item={p.item}>
          <Combobox.ItemLabel>{p.item.rawValue}</Combobox.ItemLabel>
        </Combobox.Item>
      )}
    >
      <Combobox.Label>Time zone</Combobox.Label>
      <Combobox.Control>
        <Combobox.Input placeholder="Search time zones" onFocus={(e) => e.currentTarget.select()} />
        <Combobox.Trigger aria-label="Show time zones">
          <ChevronDown size={16} />
        </Combobox.Trigger>
      </Combobox.Control>
      {!props.value && <small>System time zone · {detected}</small>}
      <Combobox.Portal>
        <Combobox.Content class="zone-menu">
          <Combobox.Listbox />
        </Combobox.Content>
      </Combobox.Portal>
    </Combobox>
  );
}
