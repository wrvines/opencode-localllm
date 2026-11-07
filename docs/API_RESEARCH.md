# Verified integration contracts

Research and testing performed 2026-11-06. No OpenCode binary was preinstalled in the initial workspace. Installed the published `@opencode/cli` 2.2.5 binary and confirmed `opencode v2.2.5`; compiled against published `@opencode/plugin`, `@opencode/client`, and `@opencode/schema` 2.2.5 declarations.

Primary documentation:

- https://opencode.ai/v2/docs/build/plugins/cli/
- https://opencode.ai/v2/docs/build/plugins/server/
- https://opencode.ai/v2/docs/build/plugins/
- https://opencode.ai/v2/docs/build/plugins/rpc/

The matching source documentation and native model-picker implementation were inspected in `anomalyco/opencode` at `d86331ce73c26c95f2e5fa283a18ac0840f656c5`. Published 2.2.5 declarations take precedence where the development branch differs. For example, this release requires explicit RPC method input/output and an events map, and model-list responses contain `data`.

| Need | Verified API used |
| --- | --- |
| Server part | `Plugin.define` from `@opencode/plugin`; package export `.` |
| TUI part | `Plugin.define` from `@opencode/plugin/tui`; package export `./tui` |
| Native slash + palette | `ctx.keymap.layer`, `mode: "global"`, `commands[].slash.name` |
| Native searchable dialogs | `ctx.ui.dialog.select`, `.prompt`, `.confirm`, `.alert` |
| Endpoint model registration | `ctx.provider.transform(editor => editor.add({info, models}))` |
| Live registry rebuild | Captured registry state + `ctx.provider.reload()`; provider reload invalidates models |
| Provider execution | `@opencode/ai/providers/openai-compatible` with `settings.baseURL` |
| Credential injection | `ctx.session.hook("model.request", ...)`; environment read at request time |
| Server/TUI communication | `Rpc.define`, `ctx.rpc.register`, `ctx.client.rpc` with Standard Schema validators |
| Persistence | Server `ctx.storage.get/set`, plugin-owned versioned JSON registry |
| TUI model list refresh | `ctx.data.location.provider.sync` and `.model.sync` |
| Current model | `ctx.ui.model.current()` |
| Existing session | `ctx.client.session.switchModel({sessionID, model: {providerID, id}})` |
| Home screen | `session.create({model, location})`, then `ctx.ui.router.navigate({type:"session", sessionID})` |

There is no public arbitrary `ctx.ui.model.set` in 2.2.5. The built-in model picker uses private TUI-local state; the plugin does not import it. Home selection therefore creates a session explicitly with the public API. Existing sessions are never recreated, interrupted, compacted, or cleared when switching. OpenCode appends its normal `model-switched` history event.

`Model.Info` cannot represent unknown tool/vision flags or numeric limits. The native provider transform uses documented conservative execution policies while the plugin preserves nullable observed metadata separately. A model-policy transform may remove plugin models; resolve checks the actual registry before activation and reports this rather than bypassing the policy.

## Pi reference

Inspected `freeyoung/pi-localllm-provider` at `9d988aeb1d335e89e902ebdd0a3c3257cfd13c8b`: `index.ts`, `detect.ts`, `index.test.ts`, `detect.test.ts`, README, and MIT license. Reused the wizard flow, endpoint submenus, native-first detection pattern, URL normalization approach, llama.cpp runtime-vs-training context distinction, Ollama capability/show/ps metadata approach, and SGLang-before-Ollama detection ordering.

Pi provider registration, Pi settings writes, generated capability defaults, sampling heuristics, template/generation probes, and model load/unload commands were not ported. IDs use immutable endpoint UUIDs rather than name slugs. Unknown metadata remains unknown, and discovery never generates tokens. The upstream MIT notice is retained in `THIRD_PARTY_NOTICES.md`.

## Backend source checks

- llama.cpp `tools/server/README.md`: `/props`, `/v1/models`, and router `/models`; native `status.value` is `loaded`/`unloaded`. `reload=1` may unload changed/removed models, so it is deliberately excluded. Router-native inventory and OpenAI inventory are unioned; global single-model props are never applied across a router catalog.
- Unsloth `unslothai/unsloth` at `a2d21d9d032b81bf141048a9ff534d99d76173d2`: `studio/backend/main.py`, `tests/test_openai_catalog.py`, and `tests/test_llama_compat_routes.py`. The live catalog uses `owned_by: unsloth-studio`, `context_length`, `loaded`, and `status.value`; port number and weight publisher do not identify the service.
- Pi's detector/tests document the Ollama native metadata fields, LM Studio `/api/v1/models`, SGLang's renamed metadata routes, and vLLM's version-plus-context discrimination. All optional APIs degrade to a basic OpenAI catalog when available.

## Verification evidence

`scripts/installed-smoke.mjs` packs and installs a production tarball, runs a genuine V2 server in isolated XDG directories, registers a mocked HTTP inference endpoint, sends a real coding-agent turn, checks environment auth, switches models, compares every preexisting history entry, preserves configuration, and restarts the server to verify restoration. It does not substitute a fake OpenCode provider registry.

`scripts/tui-smoke.py` uses a real pseudo-terminal and OpenCode TUI. Terminal escape sequences are interpreted with `pyte` so incremental screen updates are tested as users see them. Mocked tests separately cover all requested endpoint identity, duplicate-ID, offline, refresh, metadata, wizard, and switch cases. Actual LAN hardware is not accessible in this build environment; use `LIVE_TESTING.md` for that acceptance run.
