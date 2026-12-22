# Interface design guide

Use Linear as a reference for organising dense information and Raycast for finding and executing commands. Aim for a calm workspace where the current selection, available actions and outcome of each action are easy to see. This guide complements [AGENTS.md](./AGENTS.md).

## Start with the task

Give each screen a clear primary object and one obvious next action. Use real labels, compact rows and aligned columns. Reserve cards for independently meaningful groups. Keep secondary actions close to the object they affect.

For a typical collection view, put the collection name, count, filter and primary action in the toolbar. Below it, show a searchable list with a title, status and updated time. Selecting a row opens details without losing the list's scroll position. Closing details returns focus to the row. Preserve filters and selection when navigating back.

## Layout defaults

| Element | Starting value | Behaviour |
| --- | --- | --- |
| Sidebar | 232px | Collapsible, with a persistent active destination |
| Toolbar | 48px | Page title on the left, contextual actions on the right |
| Content | 16–24px inset | Align text, controls and row content to a shared grid |
| List row | 36px | Use 44–48px for touch layouts. Allow wrapping when necessary |
| Detail panel | 360px initial | Resizable on wide screens, full view on narrow screens |
| Command palette | 560px maximum width | Centre horizontally near the upper third, keep results scrollable |

Treat these as starting values. Collapse the sidebar when content becomes cramped. On phones, use a drawer and a single primary pane. Make every hover action reachable by tap. Preserve essential fields and move secondary metadata into the detail view. Support safe areas and the on-screen keyboard in native shells.

## Visual system

Use Geist Sans for UI text and Geist Mono for code, identifiers and shortcuts. Provide system fallbacks. Start with 14px body text, 13px controls, 12px supporting text and 18px semibold page titles. Use tabular numerals for comparable values.

Use a 4px spacing scale. Start with 6px corners on controls, 8px on menus and 10px on dialogs. Use 1px separators for structure. Reserve shadows for floating surfaces. Use Lucide Solid icons at 14–16px with consistent stroke weights and generous hit areas.

### Starter palette

Define these semantic CSS variables once and map them to Tailwind and Solid UI theme roles. These values are initial choices. Check contrast in the rendered component, including hover, focus and selected states.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--background` | `#FAFAFB` | `#101113` | Main canvas |
| `--surface` | `#FFFFFF` | `#18191C` | Menus and panels |
| `--foreground` | `#191A1E` | `#F3F4F6` | Primary text |
| `--muted-foreground` | `#585D68` | `#ACB1BC` | Secondary labels |
| `--border` | `#E1E3E8` | `#303238` | Decorative dividers |
| `--control-border` | `#818692` | `#797E89` | Essential control outlines |
| `--hover` | `#F0F1F4` | `#24262B` | Pointer feedback |
| `--selected` | `#E8EBFF` | `#292E50` | Active row or destination |
| `--primary` | `#454BC5` | `#ACB4FF` | Primary action and focus ring |
| `--primary-foreground` | `#FFFFFF` | `#111327` | Text on primary action |
| `--destructive` | `#B42330` | `#FF949B` | Destructive text and errors |

Default to the system theme. Persist explicit light or dark choices and apply them before first paint. Keep the accent restrained. Pair status colour with a label or icon. Avoid decorative gradients, excessive shadows and nested panels.

## Components and ownership

1. Look in the internal gallery and shared components first. Copy only the Solid UI components the feature needs. Keep reusable primitives in `components/ui`.
2. Preserve Kobalte and corvu keyboard behaviour, focus management and accessible names. Use native controls where possible. Avoid hand-rolling dialogs, menus and comboboxes.
3. Compose patterns such as a command menu, searchable table or date range picker in `components/composite`. Keep application navigation and split panes in `components/layout`.
4. Keep product-specific behaviour in features. Use TanStack Table for complex data grids. Introduce virtualisation only for measured list performance issues. Use Solid UI AI Elements only for relevant workflows.
5. Maintain a development-only `/design-system` gallery with examples of component states, long labels and both themes. Start with buttons, inputs, menus, dialogs, tooltips, list rows and the command palette.

## Commands and shortcuts

Use one command registry for the palette, menu items and keyboard bindings. Each command has a stable key, verb-first label, scope, availability rule and handler. Filter commands by context. Enforce access again on the server.

| Shortcut | Action |
| --- | --- |
| ⌘ K or Ctrl K | Open the command palette |
| ⌘ B or Ctrl B | Toggle the sidebar where available |
| / | Focus search outside editable controls |
| ↑ and ↓ | Move through results within the active list |
| Enter | Open the highlighted result |
| ⌘ Enter or Ctrl Enter | Submit the active form when indicated |
| Escape | Close the topmost overlay and restore focus |
| ? | Show available shortcuts outside editable controls |

Show platform-appropriate hints and a visible way to perform each command. Respect browser and OS shortcuts, text editing, composition events and assistive technology. Skip a binding when it conflicts. Never bind a global shortcut to immediate irreversible deletion.

## Feedback and motion

- Distinguish hover, keyboard focus, selection and the currently open item. A visible focus ring must survive selection.
- Keep existing data visible during refresh. Use stable placeholders for initial loading. Distinguish an empty collection from a filter with no matches.
- Preserve input on failure. Explain what failed and offer a next step. Use inline validation near fields. Reserve toasts for brief, non-blocking outcomes.
- Prefer undo for reversible actions. Confirm irreversible ones with the object's name and an explicit action label.
- For long-running agent tasks, show progress, a summary and expandable details. Provide cancellation when supported. Keep live output from stealing focus.
- Use 100–180ms transitions for opacity and small movements. Respect reduced motion. Avoid animation that delays input.

## Review before shipping

- [ ] Complete the primary workflow with keyboard only, including dismissing overlays and restoring focus.
- [ ] Check light and dark themes, narrow touch layout, desktop layout and 200% zoom.
- [ ] Verify accessible names, visible focus, contrast and non-colour status cues.
- [ ] Exercise loading, empty, no matches, error, disabled, success and long-content states where applicable.
- [ ] Verify responsive navigation, scroll restoration and touch alternatives to hover.
- [ ] Reuse existing tokens, update the gallery for shared changes and cover the critical interaction in Playwright.
