# Sidebar Trim · dsh-sidebar-trim

Hides the sidebar's global panel navigation — **Plugins / Plugin Market / Automation tasks / More** — and gives the vertical space back to your session list.

![Sidebar Trim — left: default, right: with the plugin](https://raw.githubusercontent.com/zxncjxzg/dsh-sidebar-trim/main/docs/comparison-en.png)

![Sidebar Trim (Chinese UI) — left: default, right: with the plugin](https://raw.githubusercontent.com/zxncjxzg/dsh-sidebar-trim/main/docs/comparison.png)

- Expanded sidebar: saves **≈158px** (4 × 36px rows plus gaps and the list's bottom margin)
- Collapsed rail / phone drawer: saves **≈192px** (wider gaps)

## Why it exists

1. On a phone the sidebar drawer is short; those four rows cost exactly the height of two or three sessions.
2. The Slot API can only add entries, never hide them: once a plugin registers in `sidebar.panellist` it owns a row, and the Plugins row is hard-wired to always show (`id === "plugins" || !unpinned.includes(id)`), so the sidebar's own pin/unpin cannot hide it either.
3. This plugin does exactly one thing: anchor on the slot contract — the only `nav` inside `[data-slot="sidebar"]` — and set it to `display: none`. No hashed class names, no DOM surgery, no fighting other plugins for registrations.

## Install

Search `dsh-sidebar-trim` in the DSH plugin market, or install this directory as a local package into the current profile.

## Six modes

Pick one in **Settings → Sidebar**; the sidebar changes as you pick — no reload, no reinstall.

![Sidebar Trim settings (Chinese UI) — the six modes: Hide all, Keep More, Keep Plugins, Keep Plugin Market, Keep Automation tasks, Hide nothing](https://raw.githubusercontent.com/zxncjxzg/dsh-sidebar-trim/main/docs/settings.png)
![Sidebar Trim settings (English UI) — the six modes: Hide all, Keep More, Keep Plugins, Keep Plugin Market, Keep Automation tasks, Hide nothing](https://raw.githubusercontent.com/zxncjxzg/dsh-sidebar-trim/main/docs/settings-en.png)

| Mode | Effect |
|---|---|
| Hide all (default) | Plugins / Plugin Market / Automation tasks / More all collapse |
| Keep “More” | Hide the three rows, keep one More button to reach the collapsed panels |
| Keep “Plugins” | Leave only the Plugins row; the rest of the navigation collapses |
| Keep “Plugin Market” | Leave only the Plugin Market row; the rest of the navigation collapses |
| Keep “Automation tasks” | Leave only the Automation tasks row; the rest of the navigation collapses |
| Hide nothing | Restore the factory sidebar, for a side-by-side look |

The choice is remembered on this host in a cookie, so it survives a restart even though the harness picks a new port each launch. Another host (a different machine, a tunnel domain), cleared site data, or a private window starts from the default.

## Undo

**Settings → Sidebar → Hide nothing** restores the rows on the spot. To remove the plugin entirely, **Settings → Plugins → turn off “Sidebar Trim”** — also without a page reload.

> With the navigation hidden, **Plugin Market** and **Automation tasks** lose their sidebar entry too; reach them from **Settings → Plugins** when needed.

## Compatibility

- Targets DSH 0.2.x (Web and desktop share the same renderer)
- Depends on the `[data-slot="sidebar"]` slot anchor and the `nav` semantics of the sidebar
- If a future release changes the sidebar structure, the plugin **fails silently** (the UI returns to normal; nothing breaks or blocks startup) and gets a patch release for the selector

## License

MIT
