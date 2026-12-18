# Plugin Market for OpenCode Desktop

A local OpenCode Desktop GUI plugin that lets you browse, install, and remove plugins from the [OpenDock](https://www.opendock.net/) catalog without editing configuration files by hand.

## Features

- Browse the OpenDock plugin catalog with search, categories, sorting, and pagination.
- Switch to an **Installed** view to review installed packages and remove them.
- Install or remove plugins directly from the Settings page with confirmation dialogs and toast feedback.
- Shows compatibility badges, installed status, available updates, download counts, and stars.
- Supports English and Chinese based on the desktop locale.
- Adds Settings page **Plugin Market** and slash commands `/market` and `/market-installed`.

## Requirements

- OpenCode Desktop 2.6.x with the Psychoscript GUI plugin runtime (`contract >= 1.21`).
- The `opencode-opendock` server plugin installed and active. Plugin Market talks to its RPC endpoints (`catalog`, `installed`, `install`, `remove`).

## Installation

### 1. Enable the OpenDock server plugin

Make sure `opencode-opendock` is installed and listed in your OpenCode plugins, for example:

```sh
opencode plugin list
```

### 2. Install this GUI plugin

Copy this repository directory to the desktop app's local plugin folder:

```sh
mkdir -p ~/.local/share/rune-opencode.stable/plugins/opendock-market
cp plugin.toml init.js ~/.local/share/rune-opencode.stable/plugins/opendock-market/
```

On other platforms, use the equivalent OpenCode Desktop data directory under `plugins/opendock-market/`.

### 3. Reload and trust the plugin

1. Open **Settings › Extensions › Plugins** and click **Reload**, or restart OpenCode Desktop.
2. When prompted with `Enable plugin "Plugin Market"?`, review the source and approve the `server-write` capability. This capability is required because installing or removing a plugin updates the OpenCode configuration via the OpenDock server plugin.
3. Open **Settings › Plugin Market**, or run `/market` or `/market-installed`.

## Usage

- **All plugins**: search the catalog, filter by category, and sort by recommendation, monthly downloads, stars, recently updated, or name.
- **Installed**: view installed packages and remove them with confirmation.
- Plugins that declare only OpenCode 1 support cannot be installed from the UI.
- Packages that do not declare OpenCode 2 support require an extra confirmation before installation.

## Files

- `plugin.toml` — plugin manifest for the Psychoscript GUI runtime.
- `init.js` — CommonJS plugin implementation using `@opencode/plugin` and `@opencode/ui`.

## Notes

- The catalog is provided by OpenDock; this plugin only renders it and forwards install/remove requests to `opencode-opendock`.
- Installing a plugin runs third-party code. Only install plugins you trust.
- Plugin trust in OpenCode Desktop is tied to the plugin file hash; editing `init.js` will prompt for approval again.
