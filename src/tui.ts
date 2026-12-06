import { Plugin } from "@opencode/plugin/tui";
import { LocalLLM } from "./rpc.js";
import { errorMessage } from "./errors.js";
import {
  Backend,
  backendLabel,
  effectiveModel,
  providerID,
  type Discovery,
  type Model,
  type ModelRef,
  type Override,
  type Registry,
  type Server,
  type ServerInput,
} from "./types.js";

const isRpcUnavailable = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "type" in error &&
  error.type === "rpc.unavailable";

export interface PluginStatusEntry {
  id: string;
  state?: { status?: string; error?: string };
}

export async function withRpcRetry<T>(
  call: () => Promise<T>,
  inspect?: () => Promise<readonly PluginStatusEntry[] | undefined>,
  delays: readonly number[] = [200, 400, 800, 1200, 1500],
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      if (!isRpcUnavailable(error)) throw error;
      const plugins = await inspect?.().catch(() => undefined);
      const entry = plugins?.find((p) => p.id === "localllm");
      if (entry?.state?.status === "failed") {
        throw new Error(
          `Local LLM server plugin failed to start: ${entry.state.error ?? "check OpenCode server logs."}`,
        );
      }
      const delay = delays[attempt];
      if (delay === undefined) {
        throw new Error(
          "Local LLM server plugin is not active on this OpenCode server yet. Wait a moment and retry, or run 'opencode reload' / 'opencode service restart' (or restart OpenCode).",
        );
      }
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

function createAPI(ctx: Plugin.Context) {
  const rpc = ctx.client.rpc(LocalLLM);
  const location = () => ctx.location ?? ctx.data.location.default();
  const options = () => ({ location: location() });
  const inspect = async (): Promise<
    readonly PluginStatusEntry[] | undefined
  > => {
    const result = await ctx.client.plugin.list({ location: location() });
    return result.data as readonly PluginStatusEntry[];
  };
  const call = <T>(fn: () => Promise<T>) => withRpcRetry(fn, inspect);
  return {
    list: (input: Parameters<typeof rpc.list>[0]) =>
      call(() => rpc.list(input, options())),
    probe: (input: Parameters<typeof rpc.probe>[0]) =>
      call(() => rpc.probe(input, options())),
    add: (input: Parameters<typeof rpc.add>[0]) =>
      call(() => rpc.add(input, options())),
    refresh: (input: Parameters<typeof rpc.refresh>[0]) =>
      call(() => rpc.refresh(input, options())),
    edit: (input: Parameters<typeof rpc.edit>[0]) =>
      call(() => rpc.edit(input, options())),
    remove: (input: Parameters<typeof rpc.remove>[0]) =>
      call(() => rpc.remove(input, options())),
    clear: (input: Parameters<typeof rpc.clear>[0]) =>
      call(() => rpc.clear(input, options())),
    enable: (input: Parameters<typeof rpc.enable>[0]) =>
      call(() => rpc.enable(input, options())),
    preference: (input: Parameters<typeof rpc.preference>[0]) =>
      call(() => rpc.preference(input, options())),
    resolve: (input: Parameters<typeof rpc.resolve>[0]) =>
      call(() => rpc.resolve(input, options())),
  };
}
export type API = Pick<
  ReturnType<typeof createAPI>,
  keyof typeof LocalLLM.methods
>;
type Context = Plugin.Context;
export interface MenuContext {
  ui: {
    dialog: Pick<
      Context["ui"]["dialog"],
      "select" | "prompt" | "alert" | "confirm"
    >;
    toast: Context["ui"]["toast"];
    router: Pick<Context["ui"]["router"], "current" | "navigate">;
    model: Pick<Context["ui"]["model"], "current">;
  };
  client: {
    session: {
      switchModel(input: {
        sessionID: string;
        model: { providerID: string; id: string };
      }): Promise<void>;
      create(input: {
        model: { providerID: string; id: string };
        location?: { directory: string };
      }): Promise<{ id: string }>;
    };
  };
  data: {
    session: Pick<Context["data"]["session"], "sync">;
    location: {
      provider: Pick<Context["data"]["location"]["provider"], "sync">;
      model: Pick<Context["data"]["location"]["model"], "sync">;
    };
  };
  location: Context["location"];
}
const yn = (value: boolean | null) =>
  value === null ? "unknown" : value ? "yes" : "no";
const activeEnabledCount = (server: Server) =>
  server.models.filter((m) => server.enabledModelIDs.includes(m.id)).length;
export function modelDescription(server: Server, model: Model): string {
  const m = effectiveModel(server, model);
  return `${m.id} | ${server.baseURL} | ${backendLabel(server.backend)} | ${server.runtime.state} | context ${m.contextWindow ?? "unknown"} | max output ${m.maxOutputTokens ?? "unknown"} | tools ${yn(m.tools)} | reasoning ${yn(m.reasoning)} | vision ${yn(m.vision)} | loaded ${yn(m.loaded)}`;
}
export function missingActive(
  registry: Registry,
  current: { providerID: string; modelID: string } | undefined,
): string | undefined {
  if (!current) return;
  const server = registry.servers.find(
    (s) => providerID(s) === current.providerID,
  );
  if (server && !server.models.some((m) => m.id === current.modelID))
    return `${current.modelID} is no longer served by ${server.name} (${server.baseURL}). Enable a replacement, then select it from Browse available models. Your session history is preserved.`;
}

export class LocalLLMMenu {
  private busy = false;
  constructor(
    private readonly ctx: MenuContext,
    private readonly api: API,
  ) {}
  async open(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      while (true) {
        const choice = await this.select("Local LLM", [
          ["servers", "Saved inference servers"],
          ["add", "Add server"],
          ["browse", "Browse available models"],
          ["refresh", "Refresh model lists"],
          ["enable", "Enable or disable models"],
          ["edit", "Edit existing server"],
          ["remove", "Remove server"],
        ]);
        if (!choice) return;
        try {
          if (choice === "add") {
            if (await this.add()) return;
          } else if (choice === "browse") {
            if (await this.browse()) return;
          } else if (choice === "refresh") {
            if (await this.refresh()) return;
          } else {
            const server = await this.pickServer();
            if (server) {
              if (choice === "servers" && (await this.serverMenu(server)))
                return;
              if (choice === "enable") await this.enable(server);
              if (choice === "edit") await this.edit(server);
              if (choice === "remove") await this.remove(server);
            }
          }
        } catch (error) {
          await this.ctx.ui.dialog.alert({
            title: "Local LLM",
            message: errorMessage(error),
          });
        }
      }
    } catch (error) {
      this.ctx.ui.toast.show({
        title: "Local LLM",
        message: errorMessage(error, "Unable to open menu."),
        variant: "error",
      });
    } finally {
      this.busy = false;
    }
  }
  private select(title: string, rows: [string, string][]) {
    return this.ctx.ui.dialog.select({
      title,
      options: rows.map(([value, title]) => ({ value, title })),
    });
  }
  private async sync(): Promise<void> {
    await Promise.all([
      this.ctx.data.location.provider.sync(this.ctx.location),
      this.ctx.data.location.model.sync(this.ctx.location),
    ]);
  }
  private async pickServer(): Promise<Server | undefined> {
    const registry = await this.api.list({});
    if (!registry.servers.length) {
      await this.ctx.ui.dialog.alert({
        title: "No saved servers",
        message: "Choose Add server to connect a local or LAN endpoint.",
      });
      return;
    }
    const id = await this.ctx.ui.dialog.select({
      title: "Saved inference servers",
      options: registry.servers.map((s) => ({
        title: s.name,
        value: s.id,
        description: `${s.baseURL} | ${backendLabel(s.backend)} | ${s.runtime.state} | ${activeEnabledCount(s)} enabled`,
        footer: s.runtime.error ?? undefined,
      })),
    });
    return registry.servers.find((s) => s.id === id);
  }
  private async connection(
    existing?: Server,
  ): Promise<ServerInput | undefined> {
    const dialog = this.ctx.ui.dialog;
    const name = await dialog.prompt({
      title: "Friendly server name",
      value: existing?.name,
      placeholder: "Primary inference",
    });
    if (name === undefined) return;
    const address = await dialog.prompt({
      title: "Inference address",
      description:
        "Hostname/IP and port, or full HTTP(S) URL. GPU allocation is managed by your inference service.",
      value: existing?.baseURL,
      placeholder: "192.168.1.50:8890",
    });
    if (address === undefined) return;
    const hasSavedKey = Boolean(existing?.hasApiKey && !existing.apiKeyEnv);
    const rawAuth = await dialog.prompt({
      title: hasSavedKey
        ? "API key (saved — leave blank to keep)"
        : "API key (optional)",
      description: hasSavedKey
        ? "Leave blank to keep the saved key, paste a new key or $VAR_NAME to replace it, or enter 'none' to remove auth."
        : "Leave blank for no auth. Paste an API key directly, or enter $VAR_NAME to read from an environment variable.",
      value: existing?.apiKeyEnv ? `$${existing.apiKeyEnv}` : "",
      placeholder: hasSavedKey
        ? "(saved)"
        : "Paste API key or $LOCAL_LLM_API_KEY",
    });
    if (rawAuth === undefined) return;
    const trimmedAuth = rawAuth.trim();
    const envMatch = trimmedAuth.match(
      /^(?:\$\{?([A-Za-z_][A-Za-z0-9_]*)\}?|env:([A-Za-z_][A-Za-z0-9_]*))$/,
    );
    const apiKeyEnv = envMatch?.[1] ?? envMatch?.[2];
    const clearApiKey = hasSavedKey && trimmedAuth.toLowerCase() === "none";
    const apiKey =
      !trimmedAuth || apiKeyEnv || clearApiKey ? undefined : trimmedAuth;
    return {
      name: name.trim(),
      address: address.trim(),
      ...(apiKeyEnv ? { apiKeyEnv } : {}),
      ...(apiKey ? { apiKey } : {}),
      ...(clearApiKey ? { clearApiKey: true } : {}),
      ...(existing?.backendHint ? { backendHint: existing.backendHint } : {}),
    };
  }
  private async chooseModels(
    found: Discovery,
    initial: string[] = [],
  ): Promise<string[] | undefined> {
    const available = new Set(found.models.map((m) => m.id));
    const selected = new Set(initial.filter((id) => available.has(id)));
    const remembered = initial.filter((id) => !available.has(id));
    while (true) {
      const action = await this.ctx.ui.dialog.select({
        title: `Enable models — ${backendLabel(found.backend)}`,
        placeholder: "Search models; Enter toggles; choose Save when finished",
        options: [
          {
            title: `Save selection (${selected.size} enabled)`,
            value: "@save",
          },
          { title: "Enable all available models", value: "@all" },
          { title: "Disable all models", value: "@none" },
          ...found.models.map((m) => ({
            title: `${selected.has(m.id) ? "[x]" : "[ ]"} ${m.name}`,
            value: `model:${m.id}`,
            description: `${m.id} | context ${m.contextWindow ?? "unknown"} | max output ${m.maxOutputTokens ?? "unknown"} | tools ${yn(m.tools)} | reasoning ${yn(m.reasoning)} | vision ${yn(m.vision)} | loaded ${yn(m.loaded)}`,
          })),
        ],
      });
      if (!action) return;
      if (action === "@save") return [...selected, ...remembered];
      if (action === "@all") found.models.forEach((m) => selected.add(m.id));
      else if (action === "@none") selected.clear();
      else {
        const id = action.slice(6);
        if (selected.has(id)) selected.delete(id);
        else selected.add(id);
      }
    }
  }
  private async add(): Promise<boolean> {
    const input = await this.connection();
    if (!input) return false;
    this.ctx.ui.toast.show({
      message: "Checking connectivity and discovering models…",
      variant: "info",
    });
    const found = await this.api.probe(input);
    const enabled = await this.chooseModels(found);
    if (!enabled) return false;
    const registry = await this.api.add({ server: input, enabled });
    await this.sync();
    const server = registry.servers.at(-1)!;
    if (
      enabled.length &&
      (await this.ctx.ui.dialog.confirm({
        title: "Server saved",
        message: `Switch to an enabled model from ${server.name}?`,
      }))
    )
      return this.browse(server.id, true);
    return false;
  }
  private async serverMenu(initial: Server): Promise<boolean> {
    let server: Server | undefined = initial;
    while (server) {
      const action = await this.select(
        `${server.name} — ${server.runtime.state}`,
        [
          ["browse", "Browse and switch models"],
          ["refresh", "Refresh this server"],
          ["enable", "Enable or disable models"],
          ["edit", "Edit connection and backend label"],
          ["remove", "Remove server"],
        ],
      );
      if (!action) return false;
      if (action === "browse") {
        if (await this.browse(server.id)) return true;
      } else if (action === "refresh") {
        if (await this.refresh(server.id)) return true;
      } else if (action === "enable") {
        await this.enable(server);
      } else if (action === "edit") {
        await this.edit(server);
      } else if (action === "remove") {
        await this.remove(server);
      }
      const registry = await this.api.list({});
      server = registry.servers.find((s) => s.id === initial.id);
    }
    return false;
  }
  private async enable(server: Server): Promise<void> {
    const enabled = await this.chooseModels(
      { backend: server.backend, models: server.models },
      server.enabledModelIDs,
    );
    if (enabled) {
      await this.api.enable({ serverID: server.id, enabled });
      await this.sync();
    }
  }
  private async edit(server: Server): Promise<void> {
    const input = await this.connection(server);
    if (!input) return;
    const currentHint = server.backendHint;
    const backendOptions: [string, string][] = currentHint
      ? [
          [currentHint, `${backendLabel(currentHint)} (current)`],
          ["auto", "Detect automatically"],
          ...Backend.options
            .filter((b) => b !== currentHint)
            .map((b) => [b, backendLabel(b)] as [string, string]),
        ]
      : [
          ["auto", "Detect automatically (current)"],
          ...Backend.options.map(
            (b) => [b, backendLabel(b)] as [string, string],
          ),
        ];
    const backend = await this.select(
      "Backend label (no API or GPU reconfiguration)",
      backendOptions,
    );
    if (!backend) return;
    input.backendHint = backend === "auto" ? undefined : Backend.parse(backend);
    await this.api.edit({ serverID: server.id, server: input });
    await this.sync();
  }
  private async remove(server: Server): Promise<void> {
    if (
      await this.ctx.ui.dialog.confirm({
        title: "Remove server",
        message: `Remove ${server.name} and its registrations? Sessions and inference services stay running.`,
      })
    ) {
      await this.api.remove({ serverID: server.id });
      await this.sync();
    }
  }
  private async refresh(serverID?: string): Promise<boolean> {
    if (!serverID) {
      const scope = await this.select("Refresh model lists", [
        ["all", "All saved servers"],
        ["one", "Choose a server"],
      ]);
      if (!scope) return false;
      if (scope === "one") {
        const server = await this.pickServer();
        if (!server) return false;
        serverID = server.id;
      }
    }
    this.ctx.ui.toast.show({
      message: "Refreshing model inventories…",
      variant: "info",
    });
    const registry = await this.api.refresh({ serverID });
    await this.sync();
    const message = missingActive(registry, this.ctx.ui.model.current());
    if (message) {
      if (
        await this.ctx.ui.dialog.confirm({
          title: "Active model disappeared",
          message: message + "\nBrowse replacements now?",
        })
      )
        return this.browse();
      return false;
    }
    const offline = registry.servers.filter(
      (s) => (!serverID || s.id === serverID) && s.runtime.state === "offline",
    );
    this.ctx.ui.toast.show({
      title: "Refresh complete",
      message: offline.length
        ? `${offline.map((s) => s.name).join(", ")} offline; saved connections and previous inventories retained.`
        : "Live inventories updated. Enable newly discovered models from the menu.",
      variant: offline.length ? "warning" : "success",
      duration: 7000,
    });
    return false;
  }
  async switch(ref: ModelRef): Promise<void> {
    const target = await this.api.resolve(ref);
    const route = this.ctx.ui.router.current();
    const model = { providerID: target.providerID, id: target.modelID };
    if (route.type === "session") {
      await this.ctx.client.session.switchModel({
        sessionID: route.sessionID,
        model,
      });
      await this.ctx.data.session.sync(route.sessionID);
    } else {
      const session = await this.ctx.client.session.create({
        model,
        ...(this.ctx.location ? { location: this.ctx.location } : {}),
      });
      this.ctx.ui.router.navigate({ type: "session", sessionID: session.id });
    }
    this.ctx.ui.toast.show({
      message: `Selected ${target.modelID}`,
      variant: "success",
    });
  }
  private async browse(
    serverID?: string,
    enabledOnly = false,
  ): Promise<boolean> {
    while (true) {
      let registry = await this.api.list({});
      const current = this.ctx.ui.model.current();
      const entries = registry.servers
        .filter((s) => !serverID || s.id === serverID)
        .flatMap((server) =>
          server.models
            .filter(
              (m) => !enabledOnly || server.enabledModelIDs.includes(m.id),
            )
            .map((m) => ({
              favorite: server.favorites.includes(m.id),
              option: {
                title: `${current?.providerID === providerID(server) && current.modelID === m.id ? "● " : ""}${server.favorites.includes(m.id) ? "★ " : ""}${effectiveModel(server, m).name}`,
                value: { serverID: server.id, modelID: m.id },
                category: server.name,
                description: modelDescription(server, m),
                footer: server.enabledModelIDs.includes(m.id)
                  ? "enabled"
                  : "disabled",
              },
            })),
        );
      if (!entries.length) {
        await this.ctx.ui.dialog.alert({
          title: "No models available",
          message:
            "Add or refresh a server, then enable a model. A healthy empty catalog is saved as empty.",
        });
        return false;
      }
      entries.sort((a, b) => Number(b.favorite) - Number(a.favorite));
      const ref = await this.ctx.ui.dialog.select({
        title: "Available models — ● current, ★ favorite",
        options: entries.map((e) => e.option),
        search: (query, options) => {
          const terms = query.toLowerCase().split(/\s+/);
          return options.filter((o) =>
            terms.every((term) =>
              `${o.title} ${o.category} ${o.description} ${o.footer}`
                .toLowerCase()
                .includes(term),
            ),
          );
        },
      });
      if (!ref) return false;
      while (true) {
        const server = registry.servers.find((s) => s.id === ref.serverID);
        const model = server?.models.find((m) => m.id === ref.modelID);
        if (!server || !model) break;
        const action = await this.select(ref.modelID, [
          ["switch", "Activate model in this session"],
          ["metadata", "View full model metadata"],
          [
            "favorite",
            server.favorites.includes(ref.modelID)
              ? "Remove favorite"
              : "Add favorite",
          ],
          ["override", "Edit model overrides"],
        ]);
        if (!action) break;
        if (action === "metadata") {
          await this.ctx.ui.dialog.alert({
            title: "Model metadata",
            message:
              modelDescription(server, model).split(" | ").join("\n") +
              `\nCurrent: ${current?.providerID === providerID(server) && current.modelID === ref.modelID ? "yes" : "no"}\nUser overrides: ${JSON.stringify(server.overrides[ref.modelID] ?? {})}\nUnknown limits use execution budgets of 4096 context / 1024 output; unknown tools and vision stay disabled until overridden.`,
          });
        } else if (action === "favorite") {
          registry = await this.api.preference({
            ...ref,
            favorite: !server.favorites.includes(ref.modelID),
          });
        } else if (action === "override") {
          const updated = await this.overrides(server, ref);
          if (updated) registry = updated;
        } else if (action === "switch") {
          if (!server.enabledModelIDs.includes(ref.modelID)) {
            if (
              !(await this.ctx.ui.dialog.confirm({
                title: "Enable model",
                message: "Enable this model in OpenCode before switching?",
              }))
            )
              continue;
            await this.api.enable({
              serverID: server.id,
              enabled: [...server.enabledModelIDs, ref.modelID],
            });
            await this.sync();
          }
          await this.switch(ref);
          return true;
        }
      }
    }
  }
  private async overrides(
    server: Server,
    ref: ModelRef,
  ): Promise<Registry | undefined> {
    const field = await this.select("Model overrides", [
      ["name", "Friendly name"],
      ["contextWindow", "Context window"],
      ["maxOutputTokens", "Maximum output tokens"],
      ["tools", "Tool-calling support"],
      ["reasoning", "Reasoning support"],
      ["vision", "Vision support"],
      ["reset", "Clear overrides (use native metadata)"],
    ]);
    if (!field) return undefined;
    const override: Override = { ...server.overrides[ref.modelID] };
    if (field === "reset") {
      const updated = await this.api.preference({ ...ref, override: {} });
      await this.sync();
      return updated;
    }
    if (field === "tools" || field === "reasoning" || field === "vision") {
      const choice = await this.select(field, [
        ["true", "Supported"],
        ["false", "Unsupported"],
        ["native", "Use native metadata"],
      ]);
      if (!choice) return undefined;
      if (choice === "native") delete override[field];
      else override[field] = choice === "true";
    } else if (
      field === "name" ||
      field === "contextWindow" ||
      field === "maxOutputTokens"
    ) {
      const value = await this.ctx.ui.dialog.prompt({
        title: field,
        description: "Leave blank to use native metadata.",
        value: String(override[field] ?? ""),
      });
      if (value === undefined) return undefined;
      if (!value.trim()) delete override[field];
      else if (field === "name") override.name = value.trim();
      else {
        const n = Number(value);
        if (!Number.isSafeInteger(n) || n <= 0)
          throw new Error("Token limits must be positive integers.");
        override[field] = n;
      }
    }
    const updated = await this.api.preference({ ...ref, override });
    await this.sync();
    return updated;
  }
}

export default Plugin.define({
  id: "localllm",
  setup(ctx) {
    const menu = new LocalLLMMenu(ctx, createAPI(ctx));
    ctx.keymap.layer(() => ({
      mode: "global",
      commands: [
        {
          id: "localllm.open",
          title: "Local LLM: manage inference servers and models",
          palette: true,
          slash: { name: "localllm" },
          run: () => menu.open(),
        },
      ],
    }));
  },
});
