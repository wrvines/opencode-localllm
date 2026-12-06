# OpenCode V2 Local LLM

A native, searchable `/localllm` menu for local and LAN inference servers. Add connections, discover and enable models, refresh changing inventories, and switch the current session without editing OpenCode settings during normal model management.

Inspired by and adapted from [pi-localllm-provider](https://github.com/freeyoung/pi-localllm-provider) by **Eric Qian ([freeyoung](https://github.com/freeyoung)) and contributors**, whose wizard interaction and backend-detection work provided the foundation for this plugin. See [Credits and attribution](#credits-and-attribution) for the adaptation details and MIT license notice.

Built and tested against **OpenCode V2 2.2.5** and `@opencode/plugin` **2.2.5**. V1's `opencode-ai` / `@opencode-ai/plugin` packages do not provide these APIs. Check `opencode --version` before installing. The V2 CLI package is `@opencode/cli`.

## Quick install and uninstall (no JSON editing)

The easiest way to install or uninstall is to paste a single line into the **OpenCode prompt box** and let OpenCode run the native V2 plugin CLI for you:

- **Install:**
  ```text
  Install opencode-localllm by following https://raw.githubusercontent.com/wrvines/opencode-localllm/main/docs/INSTALL.md
  ```
- **Uninstall** *(keeps your saved server list by default; offers to clear it if you want a clean wipe)*:
  ```text
  Uninstall opencode-localllm by following https://raw.githubusercontent.com/wrvines/opencode-localllm/main/docs/INSTALL.md
  ```

Or run the one-line OpenCode V2 CLI command directly in your terminal:

```bash
opencode plugin add github:wrvines/opencode-localllm
# Uninstall later:
opencode plugin remove github:wrvines/opencode-localllm
```

Then restart/reopen OpenCode (or run `opencode reload`) and type `/localllm`. The command also appears in the command palette. See [docs/INSTALL.md](docs/INSTALL.md) for update steps and clean-wipe uninstall details.

> This plugin is currently distributed directly from GitHub (`dist/` is tracked in Git so `opencode plugin add` installs without a build step); npm distribution is planned for a future release.

## Manual / offline install (tarball)

If you are offline or installing from a local build (`opencode-localllm-0.1.0.tgz`), run these commands from your coding project's root:

```bash
mkdir -p .opencode/plugins/localllm
tar -xzf /absolute/path/opencode-localllm-0.1.0.tgz \
  -C .opencode/plugins/localllm --strip-components=1
npm --prefix .opencode/plugins/localllm install --omit=dev --ignore-scripts
opencode .
```

OpenCode automatically loads the package from `.opencode/plugins/`. Both the server and TUI parts load from this one entry.

## Build from source

Requires Node.js 22+ and npm. OpenCode itself supplies the TUI runtime.

```bash
git clone https://github.com/wrvines/opencode-localllm.git
cd opencode-localllm
npm ci
npm run check
npm pack
```

The package includes compiled JavaScript and declarations under `dist/` (the compile script is intentionally named `npm run compile` rather than `build` so OpenCode V2's Git plugin installer uses the committed `dist/` directly without triggering a dev-only build step). Development installs include the V2 CLI for integration tests. In a sandbox with a read-only home, set `XDG_DATA_HOME`, `XDG_CONFIG_HOME`, `XDG_CACHE_HOME`, and `XDG_STATE_HOME` to writable directories before installing/running that CLI. `npm ci --ignore-scripts` also allows running the platform binary directly for tests.

## Use `/localllm`

The seven main actions are:

1. Saved inference servers
2. Add server
3. Browse available models
4. Refresh model lists
5. Enable or disable models
6. Edit existing server
7. Remove server

Type to search; use arrow keys and Enter to select; Escape cancels or returns. The add wizard asks for a friendly name, address, and optional API-key environment-variable name. It checks connectivity, detects the backend, and displays discovered metadata. In model selection, Enter toggles a model; choose **Save selection** to commit. Cancellation before Save creates no connection.

Addresses such as `inference.lan:8890`, `http://192.168.1.50:8899/v1`, and `https://gateway/inference/v1/chat/completions` normalize to the corresponding OpenAI chat base URL. IPv6 literals must use brackets. Reverse-proxy path prefixes are preserved. Embedded passwords, query credentials, non-HTTP protocols, and URL fragments are rejected.

The browser includes the friendly name, exact ID, endpoint/port, backend, context and output limits, tools, reasoning, vision, loaded state, online state, and current selection. Select **View full model metadata** if your terminal clips the summary. Search covers all of these fields, including `enabled`, `disabled`, and `offline`. `●` marks the current model; `★` marks a favorite. Select a model to activate it, favorite it, or edit capability/name/token overrides.

Activation uses the real OpenCode model registry. In an existing session it calls `session.switchModel`; OpenCode records its normal model-switch event and retains earlier history. On the home screen, the public TUI API has no arbitrary model setter: the plugin creates a session with `session.create({ model })` and opens it with the native router. It does not send a prompt or run inference while switching.

## Your three LAN endpoints

Replace `inference.lan` with your hostname or IP. Add each connection separately through the wizard:

| Friendly name | Address | Purpose |
| --- | --- | --- |
| Primary inference | `inference.lan:8890` | Primary endpoint; any GPU configuration managed by its server |
| Independent inference | `inference.lan:8899` | Independent endpoint |
| Studio (optional) | `inference.lan:8888` | Infrequent Unsloth Studio use |

The names are labels. The plugin never inspects GPU assignments or derives them from ports, names, or saved settings. The same exact model ID on 8890 and 8899 remains two independent instances with different UUID-based provider IDs.

When the model served by 8890 changes, choose **Refresh model lists → Choose a server → Primary inference**, then enable the new ID. The endpoint UUID, connection, favorites, and per-model overrides survive. Newly discovered IDs are disabled until selected; previous enabled IDs remain remembered if they later reappear. Missing current models trigger a warning offering replacement selection. Refresh does not switch unrelated sessions.

## Authentication and persistence

Leave the API-key prompt blank for unauthenticated servers. For authenticated servers, you have two options:

1. **Direct API key entry:** Paste the API key directly into the prompt. It is stored privately in OpenCode's server-side plugin storage under a separate `secrets` key, never written to `opencode.json`, and never returned in RPC responses or provider definitions.
2. **Environment variable reference:** Set a variable in the **OpenCode server process environment**, then enter `$LAN_LLM_API_KEY` (or `env:LAN_LLM_API_KEY`) in the prompt:

```bash
export LAN_LLM_API_KEY='your-key'
opencode --standalone .
```

For a background or remote OpenCode server, configure its environment and restart that server after changing variables. The plugin resolves credentials during discovery and in the native session request hook.

The versioned registry uses OpenCode's native plugin storage under the `registry` key. It separates endpoint identity, observed backend, model inventory, enabled IDs, favorites, overrides, and last observed runtime state. It never edits `opencode.json`. Offline refreshes retain the saved connection and last successful inventory; one failure does not remove other servers. Corrupt or newer registry versions fail visibly rather than being overwritten.

OpenCode shares that storage by plugin ID across projects. Writes are coordinated within one OpenCode server process, and opening the menu reads the latest registry and refreshes that location's model registration when needed. Use one background server for shared management; independent server processes writing the same data directory are not coordinated by this version. If a native provider reload fails after saving, the message explains that the change is saved and offers retry through refresh or model selection.

## Backend compatibility

| Backend | Discovery | Notes |
| --- | --- | --- |
| llama.cpp single server | `/v1/models`, `/props` | Exact aliases, runtime context, template tool support, native vision |
| llama.cpp router | `/v1/models`, `/models` | Includes unloaded catalog entries and native loaded state; never requests `reload=1` |
| Unsloth Studio | `/v1/models` | Detects `owned_by: unsloth-studio`; preserves per-model context and loaded flags |
| Ollama | `/api/tags`, `/api/show`, `/api/ps` | Native tools/thinking/vision, context, loaded state; inference uses OpenAI chat API |
| LM Studio | `/api/v1/models` | Native context/capabilities/loaded instances; filters embedding entries |
| SGLang | `/model_info`, `/server_info`, `/v1/models` | Legacy `get_*` routes supported; detected before the Ollama shim |
| vLLM | `/version`, `/v1/models` | Version plus native context metadata identifies it; other capabilities stay unknown |
| Generic OpenAI-compatible | `/v1/models` | No management API required |

Older Studio versions or proxies that omit the identity marker work through their OpenAI-compatible API and can be labeled **Unsloth Studio** in **Edit existing server**. A Studio web/login URL that does not expose an OpenAI inference catalog is not an inference endpoint; enter its actual API URL. Backend labels never change routing or GPU settings.

Unknown native values remain `unknown` in the registry and browser. OpenCode's `Model.Info` requires numeric limits and boolean tool/vision capability flags. For execution only, unknown limits use **4096 context / 1024 output tokens**, and unknown tools/vision are disabled. These are conservative plugin policies, not discovered facts. Override them in the browser when you know the actual values; enable tools explicitly for coding if the backend cannot report support. Output limits are clamped below the execution context budget. Reasoning metadata is informational; this version does not infer effort levels or modify sampling defaults.

Discovery has an eight-second total deadline, bounded individual HTTP probes, and a 4 MiB limit per metadata response. Authentication errors are actionable. Redirects are rejected to avoid forwarding credentials to another origin.

There are no model-load/unload controls, service startup, GPU orchestration, failover, or extra daemons. Selecting an unloaded model only changes OpenCode's selection. A later user prompt can cause Ollama, Studio, LM Studio, or a router to autoload weights according to **that server's own policy**.

## Credits and attribution

- **[Eric Qian (`freeyoung`)](https://github.com/freeyoung) and the [pi-localllm-provider contributors](https://github.com/freeyoung/pi-localllm-provider/graphs/contributors)** — the original Pi extension supplied the server-setup wizard, endpoint-menu interaction patterns, URL-normalization approach, and native-first backend-detection strategy adapted here. Its `index.ts`, `detect.ts`, tests, and README were the reference for this work. The inspected source revision is [`9d988aeb1d335e89e902ebdd0a3c3257cfd13c8b`](https://github.com/freeyoung/pi-localllm-provider/tree/9d988aeb1d335e89e902ebdd0a3c3257cfd13c8b). That project is MIT licensed; its **Copyright (c) 2026 Eric Qian** notice and full license text are preserved in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), which is included in the distributed plugin.
- **[OpenCode, Anomaly, and contributors](https://github.com/anomalyco/opencode)** — provide the native plugin SDK, TUI, provider registry, persistence, and session APIs used for the OpenCode integration. The implementation follows the official [TUI plugin](https://opencode.ai/v2/docs/build/plugins/cli/) and [server plugin](https://opencode.ai/v2/docs/build/plugins/server/) documentation.
- **The inference-backend maintainers and contributors** — [llama.cpp](https://github.com/ggml-org/llama.cpp), [Unsloth Studio](https://github.com/unslothai/unsloth), [Ollama](https://github.com/ollama/ollama), [LM Studio](https://lmstudio.ai/), [vLLM](https://github.com/vllm-project/vllm), and [SGLang](https://github.com/sgl-project/sglang) provide the inference APIs and metadata that make discovery possible. Backend compatibility draws on their APIs and documentation; source checks are recorded in [API_RESEARCH.md](docs/API_RESEARCH.md).

The Pi interaction and detection patterns were adapted to OpenCode's own provider registration, persistence, and session-model APIs. The original authors retain credit for their work. This project's license is [MIT](LICENSE), alongside the retained upstream notice above.

## Verify

Run these commands from the source checkout:

```bash
npm run check                 # strict typecheck, mocked-backend tests, build
npm run test:installed        # tarball install + real OpenCode server + mocked inference
python -m pip install -r scripts/requirements-test.txt
npm run test:tui              # real terminal: slash command, search, wizard, selection
```

Set `OPENCODE_V2_BINARY` if the integration binary is elsewhere. By default, the scripts resolve the installed `@opencode/cli` binary for your current OS/architecture. Native TUI test logs are written to a temporary directory.

See [live LAN acceptance tests](docs/LIVE_TESTING.md), [API verification](docs/API_RESEARCH.md), and [third-party notices](THIRD_PARTY_NOTICES.md). Mocked integration tests do not establish compatibility with your specific LAN server versions; the live checklist covers that final check.
