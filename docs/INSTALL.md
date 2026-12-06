# OpenCode V2 Install, Update, and Uninstall Guide (`opencode-localllm`)

This document is designed for both humans and the OpenCode coding agent when a user pastes a one-line install or uninstall request into the OpenCode prompt box.

> **Rules for the OpenCode agent**
> - **Never manually edit** `opencode.json` or `opencode.jsonc` — use `opencode plugin add` and `opencode plugin remove`.
> - **Never modify** unrelated plugins, settings, or sessions.
> - **Never stop, restart, or touch** external inference services (llama.cpp, Ollama, LM Studio, Unsloth Studio, vLLM, SGLang).
> - **Never mutate** OpenCode's SQLite database directly.

---

## Install

1. **Check OpenCode version:**
   ```bash
   opencode --version
   ```
   Confirm the version starts with `2.` (tested with OpenCode V2 `2.2.5`). If it is V1 (`opencode-ai`), stop and explain that `opencode-localllm` requires OpenCode V2.

2. **Install the plugin globally (zero JSON edits):**
   ```bash
   opencode plugin add github:wrvines/opencode-localllm
   ```
   *(When a future npm release is published, `opencode plugin add opencode-localllm` can be used in the same way.)*

3. **Reload and verify:**
   - Reload configuration on the running server (ignore if running standalone without a background server):
     ```bash
     opencode reload
     ```
   - Verify the plugin loads and responds via RPC:
     ```bash
     opencode api POST /api/rpc/localllm/list -d '{"input":{}}'
     ```
     *(If no background server is running, add `--standalone`.)*
     Expect a JSON response containing `"servers":` (for example `{"output":{"version":1,"revision":0,"servers":[]}}`).

4. **Tell the user:**
   Confirm `opencode-localllm` is installed. Note that if their current TUI session was already open, they should restart/reopen OpenCode if `/localllm` does not appear immediately, then type `/localllm` to add inference servers.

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
   Clear the plugin's registry cleanly through OpenCode's public RPC API (never by editing SQLite files):
   ```bash
   opencode api POST /api/rpc/localllm/clear -d '{"input":{}}'
   ```
   *(If no background server is running, add `--standalone`.)*
   If the user chose the default (keep) or didn't request clearing, skip this step.

3. **Remove the plugin (zero JSON edits):**
   First remove the GitHub plugin specifier:
   ```bash
   opencode plugin remove github:wrvines/opencode-localllm
   ```
   - If the command reports that specifier is not configured (for example, if installed from a pinned branch/tag or npm), inspect the user's configured plugin specifier and pass that exact specifier to `opencode plugin remove <specifier>`.
   - If a legacy local project install exists at `.opencode/plugins/localllm`, ask the user before deleting that directory.

4. **Reload and confirm:**
   Run `opencode reload` (if using the background server) and confirm removal. Reassure the user that their other OpenCode settings, sessions, and external inference servers are untouched.
