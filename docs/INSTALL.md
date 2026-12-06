# OpenCode V2 Install, Update, and Uninstall Guide (`opencode-localllm`)

This document is designed for both humans and the OpenCode coding agent when a user pastes a one-line install or uninstall request into the OpenCode prompt box.

> **Rules for the OpenCode agent**
> - **Use the native CLI for global plugins:** always use `opencode plugin add` and `opencode plugin remove` — never hand-edit global `~/.config/opencode/opencode.json` or `opencode.jsonc`.
> - **Never modify** unrelated plugins, settings, or sessions.
> - **Never stop, restart, or touch** external inference services (llama.cpp, Ollama, LM Studio, Unsloth Studio, vLLM, SGLang).
> - **Never mutate** OpenCode's SQLite database directly.

---

## Detecting existing or legacy installations

Before installing a fresh copy or when uninstalling, check all places an older or broken copy of `opencode-localllm` might exist:

1. **Global OpenCode config** (`${XDG_CONFIG_HOME:-$HOME/.config}/opencode/opencode.json` and `opencode.jsonc`):
   - Inspect read-only for any `plugins` entry mentioning `localllm` or `opencode-localllm` (GitHub specifiers, npm names, or legacy absolute directory paths).
   - Remove each matching specifier using the native CLI (which handles Git, npm, and local-path entries cleanly without hand-editing JSON):
     ```bash
     opencode plugin remove "<exact-specifier>"
     ```
2. **Plugin directories** (`${XDG_CONFIG_HOME:-$HOME/.config}/opencode/plugins/` and the current project's `.opencode/plugins/`):
   - Check for any subfolder, symlink, or file matching `*localllm*` (for example `.opencode/plugins/localllm` or `.opencode/plugins/opencode-localllm`).
   - Confirm with the user before deleting any legacy directory/file so user files are never removed unexpectedly.
3. **Project-local config** (current project's `opencode.json` or `opencode.jsonc`, if present):
   - `opencode plugin remove` only manages the global config. If a project-local `opencode.json` / `opencode.jsonc` contains a legacy `plugins` entry pointing to `opencode-localllm` or `localllm`, tell the user and remove **only** that entry (preserving all other keys, plugins, and formatting) so it does not collide with the global installation.

---

## Install

1. **Check OpenCode version:**
   ```bash
   opencode --version
   ```
   Confirm the version starts with `2.` (tested with OpenCode V2 `2.2.5`). If it is V1 (`opencode-ai`), stop and explain that `opencode-localllm` requires OpenCode V2.

2. **Clean up any older or broken copy first:**
   Run the checks in [Detecting existing or legacy installations](#detecting-existing-or-legacy-installations) and remove any stale/broken `localllm` entry so two versions do not collide. *(Do not clear saved server data during an upgrade/reinstall.)*

3. **Install the plugin globally (zero JSON edits):**
   ```bash
   opencode plugin add github:wrvines/opencode-localllm
   ```
   *(When a future npm release is published, `opencode plugin add opencode-localllm` can be used in the same way.)*

4. **Reload or restart the OpenCode server and verify:**
   - Reload configuration on the running server:
     ```bash
     opencode reload
     ```
   - Wait ~1–2 seconds for OpenCode V2's async server plugin activation, then verify RPC responds on the running server:
     ```bash
     opencode api POST /api/rpc/localllm/list -d '{"input":{}}'
     ```
     Expect a JSON response containing `"servers":` (for example `{"output":{"version":1,"revision":0,"servers":[]}}`).
   - If that returns `RPC is unavailable: localllm` and a background service is running (`opencode service status`), restart the background server (`opencode service restart`), wait 2 seconds, and re-run the check.
   - *(Note: On OpenCode V2 2.4+, a one-shot `--standalone` call to `opencode api` can exit before async plugin boot finishes; if no background server is running, confirming `opencode plugin add` succeeded and restarting the OpenCode TUI is sufficient.)*

5. **Tell the user:**
   Confirm `opencode-localllm` is installed (and mention any older copy that was cleaned up). Note that if their current TUI session was already open, they should restart/reopen OpenCode if `/localllm` does not appear immediately, then type `/localllm` to add inference servers.

---

## Update

1. Run:
   ```bash
   opencode plugin update github:wrvines/opencode-localllm
   ```
   If OpenCode reports the Git specifier needs a reinstall to pull the latest commit on `main`, run:
   ```bash
   opencode plugin remove github:wrvines/opencode-localllm
   opencode plugin add github:wrvines/opencode-localllm
   ```
2. Run `opencode reload` (if using the background server) and verify with `opencode api POST /api/rpc/localllm/list -d '{"input":{}}'`. Saved servers, favorites, and overrides are preserved across updates.

---

## Uninstall

1. **Ask the user about saved server data (default: keep):**
   Before removing the plugin, ask the user:
   > Do you want to **keep** your saved inference servers, favorites, and model overrides so a future reinstall remembers them (default), or **clear** all saved `localllm` data first?

2. **Only if the user explicitly asks to clear saved data:**
   Attempt to clear the plugin's registry cleanly through OpenCode's public RPC API (never by editing SQLite files):
   ```bash
   opencode api POST /api/rpc/localllm/clear -d '{"input":{}}'
   ```
   *(If no background server is running, add `--standalone`.)*
   - If the currently installed copy is broken or not loaded and this RPC call returns an error (such as HTTP 404), do **not** abort the uninstall — note to the user that the old plugin was not responding so storage clearing was skipped, and proceed with removing the plugin files/config.
   - If the user chose the default (keep) or didn't request clearing, skip this step.

3. **Remove all installed copies:**
   - First try removing the standard GitHub specifier:
     ```bash
     opencode plugin remove github:wrvines/opencode-localllm
     ```
   - Then run every check in [Detecting existing or legacy installations](#detecting-existing-or-legacy-installations) to catch any older npm specifier, local path in global/project config, or `*localllm*` folder under global or `.opencode/plugins/` directories.

4. **Reload and confirm:**
   Run `opencode reload` (if using the background server) and confirm what was removed. Reassure the user that their other OpenCode settings, sessions, and external inference servers are untouched.
