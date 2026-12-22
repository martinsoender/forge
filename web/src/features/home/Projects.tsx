import { For, Show } from "solid-js";
import { DropdownMenu } from "@kobalte/core/dropdown-menu";
import { Timestamp } from "../../components/ui/Timestamp";
import {
  createSolidTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
} from "@tanstack/solid-table";
import { ArrowUp, ArrowDown, Check, Columns3, Search, Folder } from "lucide-solid";
import { storedFormat, storedZone } from "../../dateTime";
import "./projects.css";

const owners = ["Alex Rivera", "Jamie Chen", "Sam Lee", "Maya Patel", "Jordan Kim"];
const statuses = ["Active", "Planning", "On hold", "Completed"];
const projects = [
  "Customer portal",
  "Search indexing",
  "Design system",
  "Mobile onboarding",
  "Usage reports",
  "API gateway",
  "Billing migration",
  "Notification center",
  "Release automation",
  "Data import",
  "Workspace roles",
  "Audit log",
  "Developer docs",
  "Account recovery",
  "Team invitations",
].map((project, i) => {
  const updated = Date.parse("2026-12-21T02:15:37Z") - i * 67891234;
  return {
    project,
    owner: owners[i % owners.length],
    status: statuses[[0, 1, 0, 2, 3, 1, 0, 3][i % 8]],
    created: new Date(updated - (i + 3) * 185319000).toISOString(),
    updated: new Date(updated).toISOString(),
  };
});
const labels = {
  project: "Project",
  status: "Status",
  owner: "Owner",
  created: "Created",
  updated: "Updated",
};
type Field = keyof typeof labels;
const fields = Object.keys(labels) as Field[];

export function createProjectsTable() {
  return createSolidTable({
    data: projects,
    columns: fields.map((key) => ({
      accessorKey: key,
      header: labels[key],
      enableHiding: key !== "project",
      enableGlobalFilter: key !== "updated" && key !== "created",
      filterFn: "equalsString" as const,
    })),
    initialState: { sorting: [{ id: "updated", desc: true }] },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });
}
export function Projects(props: { table: ReturnType<typeof createProjectsTable> }) {
  const format = storedFormat();
  const zone = storedZone() ?? new Intl.DateTimeFormat().resolvedOptions().timeZone;
  const table = props.table;
  const rows = () => table.getRowModel().rows;
  const filtered = () => table.getState().globalFilter || table.getState().columnFilters.length;
  return (
    <section class="projects" aria-label="Projects">
      <div class="project-heading">
        <h2>Projects</h2>
        <span aria-live="polite">
          {rows().length} of {projects.length}
        </span>
        <small>Sample data</small>
      </div>
      <div class="tools">
        <div class="search">
          <Search size={16} />
          <input
            aria-label="Search projects"
            type="search"
            placeholder="Search projects…"
            value={table.getState().globalFilter ?? ""}
            onInput={(e) => table.setGlobalFilter(e.currentTarget.value)}
          />
        </div>
        <For each={["status", "owner"] as const}>
          {(key) => {
            const column = table.getColumn(key)!;
            return (
              <select
                aria-label={labels[key]}
                value={String(column.getFilterValue() ?? "")}
                onChange={(e) => column.setFilterValue(e.currentTarget.value || undefined)}
              >
                <option value="">{key === "status" ? "All statuses" : "All owners"}</option>
                <For each={key === "status" ? statuses : owners}>
                  {(item) => <option>{item}</option>}
                </For>
              </select>
            );
          }}
        </For>
        <Show when={filtered()}>
          <button
            class="clear"
            onClick={() => {
              table.setState((state) => ({ ...state, globalFilter: "", columnFilters: [] }));
            }}
          >
            Clear filters
          </button>
        </Show>
        <DropdownMenu placement="bottom-end">
          <DropdownMenu.Trigger class="columns">
            <Columns3 size={15} />
            Columns
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content class="column-menu">
              <For each={table.getAllLeafColumns().filter((c) => c.getCanHide())}>
                {(column) => (
                  <DropdownMenu.CheckboxItem
                    checked={column.getIsVisible()}
                    onChange={(value) => column.toggleVisibility(value)}
                    closeOnSelect={false}
                  >
                    {labels[column.id as Field]}
                    <DropdownMenu.ItemIndicator>
                      <Check size={15} />
                    </DropdownMenu.ItemIndicator>
                  </DropdownMenu.CheckboxItem>
                )}
              </For>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu>
      </div>
      <div class="grid-scroll" tabindex="0" role="region" aria-label="Project results">
        <table aria-label="Sample projects">
          <thead>
            <tr>
              <For each={table.getVisibleLeafColumns()}>
                {(col) => (
                  <th
                    scope="col"
                    aria-sort={
                      col.getIsSorted() === "asc"
                        ? "ascending"
                        : col.getIsSorted() === "desc"
                          ? "descending"
                          : "none"
                    }
                  >
                    <button onClick={col.getToggleSortingHandler()}>
                      {labels[col.id as Field]}
                      <Show when={col.getIsSorted()}>
                        {col.getIsSorted() === "asc" ? (
                          <ArrowUp size={14} />
                        ) : (
                          <ArrowDown size={14} />
                        )}
                      </Show>
                    </button>
                  </th>
                )}
              </For>
            </tr>
          </thead>
          <tbody>
            <For each={rows()}>
              {(row) => (
                <tr>
                  <For each={row.getVisibleCells()}>
                    {(cell) => {
                      const key = cell.column.id as Field;
                      const value = row.original[key];
                      return (
                        <td>
                          {key === "created" || key === "updated" ? (
                            <Timestamp iso={value} zone={zone} format={format} />
                          ) : key === "status" ? (
                            <span class="state" data-state={value}>
                              {value}
                            </span>
                          ) : key === "project" ? (
                            <span class="project-name">
                              <Folder size={15} />
                              {value}
                            </span>
                          ) : (
                            value
                          )}
                        </td>
                      );
                    }}
                  </For>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
      <Show when={!rows().length}>
        <p class="py-10 text-center">
          No matching projects. Try another search or clear the filters.
        </p>
      </Show>
    </section>
  );
}
