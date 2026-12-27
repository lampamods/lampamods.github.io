---
name: lampa-plugin
description: Use when creating, modifying, or debugging JavaScript plugins for the Lampa media app.
---

# Lampa plugin development

Resolve all paths from the root of the `lampamods.github.io` repository.

- `lampa-source/` contains the Lampa source code. Verify API methods, arguments, and events against the implementation in `lampa-source/src/`. See `lampa-source/plugins/` for examples of built-in plugins.
- `lampa/` contains the built Lampa app. When creating or modifying a plugin, check the version in `lampa/assembly.json` and verify the APIs, event order, and hooks the plugin uses in `lampa/app.min.js`. Check `lampa/index.html` for loader behavior when relevant. If the source and build differ, target the local build.
- `lampa-source/docs/en/` contains the English plugin development guide. Start with `README.md` in that directory and read the sections relevant to the task.

## Development workflow

1. For a new plugin, read `01-getting-started.md` and `02-lifecycle.md`. Review a similar external plugin in the repository root.
2. Write each external plugin as a standalone `.js` file in the repository root. Access the API through `window.Lampa` and use both the source and the built app as references.
3. Use a unique flag on `window` to prevent duplicate registration. If `window.appready` is truthy, initialize immediately. Otherwise, use `Lampa.Listener.follow` to listen for the `app` event and initialize when its type is `ready`.
4. Review the implementation against `11-pitfalls.md`. For temporary components, check that they remove event listeners on destruction and restore focus when the UI closes.

## Guide sections in `lampa-source/docs/en/`

| Topic | Files |
| --- | --- |
| Events, storage, and network requests | `03-events.md`, `04-storage-network.md` |
| Templates, localization, and UI components | `05-templates-lang.md`, `06-ui-components.md` |
| Navigation, focus, and remote controls | `07-navigation.md`, `13-controller.md` |
| Settings, manifest, and menus | `08-settings.md`, `09-manifest-menu.md` |
| Player integration | `10-player.md` |
| Debugging and logging | `12-debug.md` |
