import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LocalLLMMenu,
  missingActive,
  modelDescription,
  withRpcRetry,
  type API,
  type MenuContext,
} from "../src/tui.js";
import { LocalLLMService } from "../src/service.js";
import { providerID, type Registry } from "../src/types.js";

function harness() {
  const store = new Map<string, unknown>();
  const service = new LocalLLMService(
    {
      get: async (k) => structuredClone(store.get(k)),
      set: async (k, value) => {
        store.set(k, structuredClone(value));
      },
      remove: async (k) => {
        store.delete(k);
      },
    },
    async () => {},
    {
      fetch: async (url) =>
        String(url).endsWith("/v1/models")
          ? Response.json({ data: [{ id: "coder" }] })
          : Response.json({}, { status: 404 }),
    },
    { LAN_KEY: "env-secret" },
  );
  const api: API = {
    list: async () => service.snapshot(),
    probe: (input) => service.probe(input),
    add: (input) => service.add(input.server, input.enabled),
    refresh: (input) => service.refresh(input.serverID),
    edit: (input) => service.edit(input.serverID, input.server),
    remove: (input) => service.remove(input.serverID),
    clear: () => service.clear(),
    enable: (input) => service.enable(input.serverID, input.enabled),
    preference: (input) => service.preference(input, input),
    resolve: async (ref) => ({
      providerID: providerID(service.selectable(ref)),
      modelID: ref.modelID,
    }),
  };
  const choices: (string | undefined)[] = [],
    prompts: (string | undefined)[] = [],
    confirms: boolean[] = [];
  const menus: string[][] = [],
    descriptions: string[][] = [],
    toasts: { title?: string; message: string; variant?: string }[] = [],
    alerts: string[] = [],
    switches: unknown[] = [],
    creates: unknown[] = [];
  let route: ReturnType<MenuContext["ui"]["router"]["current"]> = {
    type: "home",
  };
  const ctx: MenuContext = {
    location: { directory: "/project" },
    ui: {
      dialog: {
        select: async (options) => {
          menus.push(options.options.map((o) => o.title));
          descriptions.push(options.options.map((o) => o.description ?? ""));
          const choice = choices.shift();
          if (choice === undefined) return undefined;
          const option = options.options.find((o) =>
            o.title.startsWith(choice),
          );
          assert.ok(option, `missing option ${choice} in ${options.title}`);
          return option.value;
        },
        prompt: async () => prompts.shift(),
        confirm: async () => confirms.shift() ?? false,
        alert: async (o) => {
          alerts.push(o.message);
        },
      },
      toast: {
        show(t) {
          toasts.push(t);
        },
      },
      router: {
        current: () => route,
        navigate: (to) => {
          if (to.type === "session") route = to;
        },
      },
      model: { current: () => undefined },
    },
    client: {
      session: {
        switchModel: async (input) => {
          switches.push(input);
        },
        create: async (input) => {
          creates.push(input);
          return { id: "new-session" };
        },
      },
    },
    data: {
      session: { sync: async () => {} },
      location: {
        provider: { sync: async () => {} },
        model: { sync: async () => {} },
      },
    },
  };
  const menu = new LocalLLMMenu(ctx, api);
  return {
    service,
    api,
    ctx,
    choices,
    prompts,
    confirms,
    menus,
    descriptions,
    toasts,
    alerts,
    switches,
    creates,
    menu,
    get route() {
      return route;
    },
    set route(value) {
      route = value;
    },
  };
}
test("native command menu includes all seven actions and wizard saves selected models", async () => {
  const h = harness();
  await h.service.initialize();
  h.choices.push("Add server", "[ ] coder", "Save selection", undefined);
  h.prompts.push("Primary", "lan:8890", "");
  await h.menu.open();
  assert.deepEqual(h.menus[0], [
    "Saved inference servers",
    "Add server",
    "Browse available models",
    "Refresh model lists",
    "Enable or disable models",
    "Edit existing server",
    "Remove server",
  ]);
  assert.equal(h.service.snapshot().servers[0]?.baseURL, "http://lan:8890/v1");
  assert.deepEqual(h.service.snapshot().servers[0]?.enabledModelIDs, ["coder"]);
  assert.deepEqual(h.alerts, []);
});
test("existing session switching calls only the supported switch API, home creates a modeled session", async () => {
  const h = harness();
  await h.service.initialize();
  const registry = await h.service.add(
    { name: "Primary", address: "lan:8890" },
    ["coder"],
  );
  const serverID = registry.servers[0]!.id;
  await h.menu.switch({ serverID, modelID: "coder" });
  assert.equal(h.creates.length, 1);
  assert.deepEqual(h.route, { type: "session", sessionID: "new-session" });
  h.route = { type: "session", sessionID: "existing" };
  await h.menu.switch({ serverID, modelID: "coder" });
  assert.equal(h.creates.length, 1);
  assert.deepEqual(h.switches, [
    {
      sessionID: "existing",
      model: { providerID: providerID(registry.servers[0]!), id: "coder" },
    },
  ]);
});
test("home switching preserves the complete native location reference", async () => {
  const h = harness();
  await h.service.initialize();
  h.ctx.location = { directory: "/project", workspaceID: "workspace-1" };
  const registry = await h.service.add(
    { name: "Primary", address: "lan:8890" },
    ["coder"],
  );
  await h.menu.switch({ serverID: registry.servers[0]!.id, modelID: "coder" });
  assert.deepEqual(h.creates, [
    {
      model: { providerID: providerID(registry.servers[0]!), id: "coder" },
      location: h.ctx.location,
    },
  ]);
});
test("TUI displays actionable plain RPC error objects", async () => {
  const h = harness();
  await h.service.initialize();
  h.api.probe = async () => {
    throw {
      type: "operation",
      message: "Set LAN_KEY in the OpenCode server environment.",
      data: {},
    };
  };
  h.choices.push("Add server", undefined);
  h.prompts.push("private", "lan:8890", "LAN_KEY");
  await h.menu.open();
  assert.deepEqual(h.alerts, [
    "Set LAN_KEY in the OpenCode server environment.",
  ]);
});
test("cancelled wizard never persists and failed operations return to the menu", async () => {
  const h = harness();
  await h.service.initialize();
  h.choices.push("Add server", undefined);
  h.prompts.push("cancelled", undefined);
  await h.menu.open();
  assert.equal(h.service.snapshot().servers.length, 0);
  h.choices.push("Add server", undefined);
  h.prompts.push("bad", "ftp://lan", "");
  await h.menu.open();
  assert.equal(h.alerts.length, 1);
  assert.equal(h.service.snapshot().servers.length, 0);
});
test("wizard supports both direct API keys and $VAR_NAME env references", async () => {
  const h = harness();
  await h.service.initialize();
  h.choices.push(
    "Add server",
    "[ ] coder",
    "Save selection",
    "Add server",
    "[ ] coder",
    "Save selection",
    undefined,
  );
  h.prompts.push(
    "Direct Key Server",
    "lan:8890",
    "sk-pasted-key-123",
    "Env Key Server",
    "lan:8899",
    "$LAN_KEY",
  );
  await h.menu.open();
  const servers = h.service.snapshot().servers;
  assert.equal(servers[0]?.hasApiKey, true);
  assert.equal(servers[0]?.apiKeyEnv, undefined);
  assert.equal(JSON.stringify(servers).includes("sk-pasted-key-123"), false);
  assert.equal(
    await h.service.authorization(providerID(servers[0]!)),
    "Bearer sk-pasted-key-123",
  );
  assert.equal(servers[1]?.apiKeyEnv, "LAN_KEY");
  assert.equal(servers[1]?.hasApiKey, undefined);
  assert.equal(
    await h.service.authorization(providerID(servers[1]!)),
    "Bearer env-secret",
  );
});
test("browser shows unknown metadata and warns only for an affected current model", async () => {
  const h = harness();
  await h.service.initialize();
  const registry = await h.service.add(
    { name: "Primary", address: "lan:8890" },
    ["coder"],
  );
  const server = registry.servers[0]!;
  const desc = modelDescription(server, server.models[0]!);
  assert.match(desc, /tools unknown/);
  assert.match(desc, /loaded unknown/);
  assert.match(desc, /8890/);
  assert.match(
    missingActive(registry, {
      providerID: providerID(server),
      modelID: "old",
    })!,
    /no longer served/,
  );
  assert.equal(
    missingActive(registry, { providerID: "unrelated", modelID: "old" }),
    undefined,
  );
});
test("remembered swapped model IDs do not inflate enabled count and survive Disable all", async () => {
  let served = ["old-coder"];
  let stored: unknown;
  const service = new LocalLLMService(
    {
      get: async () => stored,
      set: async (_, v) => {
        stored = v;
      },
    },
    async () => {},
    {
      fetch: async (url) =>
        String(url).endsWith("/v1/models")
          ? Response.json({ data: served.map((id) => ({ id })) })
          : Response.json({}, { status: 404 }),
    },
  );
  await service.initialize();
  const h = harness();
  h.api.list = async () => service.snapshot();
  h.api.enable = (input) => service.enable(input.serverID, input.enabled);
  const added = await service.add({ name: "Primary", address: "lan:8890" }, [
    "old-coder",
  ]);
  served = ["new-coder"];
  await service.refresh(added.servers[0]!.id);
  h.choices.push(
    "Enable or disable models",
    "Primary",
    "Disable all models",
    "Save selection (0 enabled)",
    undefined,
  );
  await h.menu.open();
  assert.match(h.descriptions[1]?.[0] ?? "", /0 enabled/);
  assert.deepEqual(service.snapshot().servers[0]?.enabledModelIDs, [
    "old-coder",
  ]);
});
test("edit preserves current backendHint first; browse loops sub-actions and auto-closes on switch", async () => {
  const h = harness();
  await h.service.initialize();
  await h.service.add(
    { name: "Studio", address: "lan:8888", backendHint: "unsloth" },
    ["coder"],
  );
  h.choices.push(
    "Edit existing server",
    "Studio",
    "Unsloth Studio (current)",
    "Browse available models",
    "coder",
    "Add favorite",
    "Activate model in this session",
  );
  h.prompts.push("Studio Renamed", "http://lan:8888/v1", "");
  await h.menu.open();
  assert.equal(h.service.snapshot().servers[0]?.backendHint, "unsloth");
  assert.equal(h.service.snapshot().servers[0]?.name, "Studio Renamed");
  assert.deepEqual(h.service.snapshot().servers[0]?.favorites, ["coder"]);
  assert.equal(h.creates.length, 1);
  // Menu closed automatically after switch without needing an extra undefined/Escape.
  assert.equal(h.choices.length, 0);
});
test("single-server refresh toast ignores unrelated offline servers", async () => {
  const onlinePorts = new Set(["8890"]);
  let stored: unknown;
  const service = new LocalLLMService(
    {
      get: async () => stored,
      set: async (_, v) => {
        stored = v;
      },
    },
    async () => {},
    {
      fetch: async (url) => {
        const u = new URL(String(url));
        if (!onlinePorts.has(u.port)) throw new Error("offline");
        return u.pathname === "/v1/models"
          ? Response.json({ data: [{ id: "coder" }] })
          : Response.json({}, { status: 404 });
      },
    },
  );
  await service.initialize();
  const h = harness();
  h.api.list = async () => service.snapshot();
  h.api.refresh = (input) => service.refresh(input.serverID);
  onlinePorts.add("8899");
  await service.add({ name: "Primary", address: "lan:8890" }, ["coder"]);
  await service.add({ name: "OfflineBox", address: "lan:8899" }, ["coder"]);
  onlinePorts.delete("8899");
  await service.refresh();
  h.choices.push(
    "Refresh model lists",
    "Choose a server",
    "Primary",
    undefined,
  );
  await h.menu.open();
  const completionToast = h.toasts.find((t) => t.title === "Refresh complete");
  assert.equal(completionToast?.variant, "success");
});
test("withRpcRetry recovers from cold-start rpc.unavailable and diagnoses persistent failures", async () => {
  let attempts = 0;
  const ok = await withRpcRetry(
    async () => {
      if (++attempts < 3)
        throw {
          type: "rpc.unavailable",
          message: "RPC is unavailable: localllm",
        };
      return "ready";
    },
    async () => [],
    [1, 1, 1],
  );
  assert.equal(ok, "ready");
  assert.equal(attempts, 3);
  await assert.rejects(
    withRpcRetry(
      async () => {
        throw {
          type: "rpc.unavailable",
          message: "RPC is unavailable: localllm",
        };
      },
      async () => [
        {
          id: "localllm",
          state: { status: "failed", error: "corrupt registry" },
        },
      ],
      [1, 1],
    ),
    /failed to start: corrupt registry/,
  );
  await assert.rejects(
    withRpcRetry(
      async () => {
        throw {
          type: "rpc.unavailable",
          message: "RPC is unavailable: localllm",
        };
      },
      async () => [],
      [1],
    ),
    /opencode reload/,
  );
  let nonRetryAttempts = 0;
  await assert.rejects(
    withRpcRetry(
      async () => {
        nonRetryAttempts++;
        throw { type: "operation", message: "bad URL" };
      },
      async () => [],
      [1, 1],
    ),
    (err: unknown) =>
      typeof err === "object" &&
      err !== null &&
      "message" in err &&
      err.message === "bad URL",
  );
  assert.equal(nonRetryAttempts, 1);
});
