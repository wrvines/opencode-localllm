import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LocalLLMMenu,
  missingActive,
  modelDescription,
  type API,
  type MenuContext,
} from "../src/tui.js";
import { LocalLLMService } from "../src/service.js";
import { providerID, type Registry } from "../src/types.js";

function harness() {
  let stored: Registry | undefined;
  const service = new LocalLLMService(
    {
      get: async () => stored,
      set: async (_, value) => {
        stored = value;
      },
    },
    async () => {},
    {
      fetch: async (url) =>
        String(url).endsWith("/v1/models")
          ? Response.json({ data: [{ id: "coder" }] })
          : Response.json({}, { status: 404 }),
    },
  );
  const api: API = {
    list: async () => service.snapshot(),
    probe: (input) => service.probe(input),
    add: (input) => service.add(input.server, input.enabled),
    refresh: (input) => service.refresh(input.serverID),
    edit: (input) => service.edit(input.serverID, input.server),
    remove: (input) => service.remove(input.serverID),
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
      toast: { show() {} },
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
