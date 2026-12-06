import { test } from "node:test";
import assert from "node:assert/strict";
import { LocalLLMService } from "../src/service.js";
import { providers } from "../src/providers.js";
import { providerID, type Registry } from "../src/types.js";

export function fixture() {
  let saved: Registry | undefined;
  let reloads = 0;
  let failSave = false;
  const catalogs = new Map<string, string[] | null>([
    ["8890", ["coder"]],
    ["8899", ["coder"]],
    ["8888", ["studio"]],
  ]);
  const requests: string[] = [];
  const fetcher: typeof fetch = async (url) => {
    const u = new URL(String(url)),
      models = catalogs.get(u.port);
    requests.push(u.toString());
    if (!models) throw new Error("offline");
    if (u.pathname === "/v1/models")
      return Response.json({ data: models.map((id) => ({ id })) });
    if (u.pathname === "/props")
      return Response.json({
        model_path: "coder.gguf",
        default_generation_settings: { n_ctx: 32768 },
        chat_template_caps: { supports_tool_calls: true },
      });
    return Response.json({}, { status: 404 });
  };
  const storage = {
    get: async () => structuredClone(saved),
    set: async (_key: string, value: Registry) => {
      if (failSave) throw new Error("disk full");
      saved = structuredClone(value);
    },
  };
  const reload = async () => {
    reloads++;
  };
  const service = new LocalLLMService(
    storage,
    reload,
    { fetch: fetcher },
    { LAN_KEY: "private-secret" },
  );
  return {
    service,
    catalogs,
    requests,
    storage,
    reload,
    get saved() {
      return saved;
    },
    get reloads() {
      return reloads;
    },
    set failSave(v: boolean) {
      failSave = v;
    },
  };
}
test("M1/M2: add 8890, register, add 8899, refresh changed inventory without recreating endpoint", async () => {
  const f = fixture();
  await f.service.initialize();
  let registry = await f.service.add({ name: "Primary", address: "lan:8890" }, [
    "coder",
  ]);
  const first = registry.servers[0]!;
  assert.equal(providers(registry)[0]?.models[0]?.id, "coder");
  await f.service.preference(
    { serverID: first.id, modelID: "coder" },
    { favorite: true, override: { contextWindow: 16384, tools: true } },
  );
  registry = await f.service.add({ name: "Independent", address: "lan:8899" }, [
    "coder",
  ]);
  const second = registry.servers[1]!;
  assert.notEqual(providerID(first), providerID(second));
  assert.equal(
    f.service.selectable({ serverID: first.id, modelID: "coder" }).id,
    first.id,
  );
  assert.equal(
    f.service.selectable({ serverID: second.id, modelID: "coder" }).id,
    second.id,
  );
  f.catalogs.set("8890", ["new-coder"]);
  registry = await f.service.refresh(first.id);
  assert.equal(registry.servers[0]?.id, first.id);
  assert.equal(registry.servers[0]?.baseURL, first.baseURL);
  assert.deepEqual(registry.servers[0]?.favorites, ["coder"]);
  assert.deepEqual(registry.servers[0]?.overrides.coder, {
    contextWindow: 16384,
    tools: true,
  });
  assert.equal(registry.servers[0]?.models[0]?.id, "new-coder");
  assert.equal(providers(registry)[0]?.models.length, 0); // New IDs require explicit opt-in.
  assert.equal(providers(registry)[1]?.models[0]?.id, "coder");
  registry = await f.service.enable(first.id, ["new-coder"]);
  assert.equal(providers(registry)[0]?.models[0]?.id, "new-coder");
  assert.equal(JSON.stringify(registry).includes("gpu"), false);
  assert.equal(f.reloads, 5);
});
test("8888 optional Studio hint, offline server preservation, restart persistence and serialized writes", async () => {
  const f = fixture();
  await f.service.initialize();
  await Promise.all([
    f.service.add({ name: "Primary", address: "lan:8890" }, ["coder"]),
    f.service.add(
      { name: "Studio", address: "lan:8888", backendHint: "unsloth" },
      ["studio"],
    ),
  ]);
  f.catalogs.set("8888", null);
  const registry = await f.service.refresh();
  assert.equal(registry.servers.length, 2);
  assert.equal(registry.servers[0]?.runtime.state, "online");
  assert.equal(registry.servers[1]?.runtime.state, "offline");
  assert.equal(registry.servers[1]?.models[0]?.id, "studio");
  assert.equal(registry.servers[1]?.backend, "unsloth");
  const restarted = new LocalLLMService(f.storage, f.reload);
  await restarted.initialize();
  assert.deepEqual(restarted.snapshot(), registry);
});
test("plugin instances sharing native storage cannot overwrite each other's endpoints", async () => {
  const f = fixture();
  await f.service.initialize();
  const second = new LocalLLMService(f.storage, f.reload, {
    fetch: async (url) =>
      String(url).endsWith("/v1/models")
        ? Response.json({ data: [{ id: "other" }] })
        : Response.json({}, { status: 404 }),
  });
  await second.initialize();
  await Promise.all([
    f.service.add({ name: "Primary", address: "lan:8890" }, ["coder"]),
    second.add({ name: "Independent", address: "lan:8899" }, ["other"]),
  ]);
  const latest = await f.service.read();
  assert.deepEqual(
    latest.servers.map((s) => s.name),
    ["Primary", "Independent"],
  );
  assert.deepEqual(await second.read(), latest);
});
test("auth refs stay references; failed persistence does not mutate state", async () => {
  const f = fixture();
  await f.service.initialize();
  await assert.rejects(
    f.service.probe({
      name: "Private",
      address: "lan:8890",
      apiKeyEnv: "MISSING",
    }),
    /Set MISSING/,
  );
  const registry = await f.service.add(
    { name: "Private", address: "lan:8890", apiKeyEnv: "LAN_KEY" },
    ["coder"],
  );
  assert.equal(JSON.stringify(registry).includes("private-secret"), false);
  assert.equal(
    JSON.stringify(providers(registry)).includes("private-secret"),
    false,
  );
  f.failSave = true;
  await assert.rejects(f.service.remove(registry.servers[0]!.id), /disk full/);
  assert.deepEqual(f.service.snapshot(), registry);
});
test("corrupt or future registries are rejected without overwriting", async () => {
  let writes = 0;
  const service = new LocalLLMService(
    {
      get: async () => ({ version: 2 }),
      set: async () => {
        writes++;
      },
    },
    async () => {},
  );
  await assert.rejects(service.initialize());
  assert.equal(writes, 0);
});
test("failed registry reload reports saved state and retries registration without duplicate add", async () => {
  const f = fixture();
  let attempts = 0;
  const service = new LocalLLMService(
    f.storage,
    async () => {
      if (++attempts === 1) throw new Error("reload unavailable");
    },
    {
      fetch: async (url) =>
        String(url).endsWith("/v1/models")
          ? Response.json({ data: [{ id: "coder" }] })
          : Response.json({}, { status: 404 }),
    },
  );
  await service.initialize();
  await assert.rejects(
    service.add({ name: "Primary", address: "lan:8890" }, ["coder"]),
    /Changes were saved/,
  );
  assert.equal(service.snapshot().servers.length, 1);
  await service.retryRegistration();
  assert.equal(attempts, 2);
  assert.equal(f.saved?.servers.length, 1);
});
test("rename and backend changes preserve identity even offline; overrides stay separate from observations", async () => {
  const f = fixture();
  await f.service.initialize();
  const registry = await f.service.add(
    { name: "Primary", address: "lan:8890" },
    ["coder"],
  );
  const id = registry.servers[0]!.id;
  f.catalogs.set("8890", null);
  await f.service.edit(id, {
    name: "Two GPUs today",
    address: "lan:8890",
    backendHint: "unsloth",
  });
  const next = await f.service.refresh(id);
  assert.equal(next.servers[0]?.id, id);
  assert.equal(next.servers[0]?.runtime.state, "offline");
  assert.equal(providers(next)[0]?.info.id, providerID(registry.servers[0]!));
});
test("clearing backendHint re-detects when online and stays editable offline; empty override deletes key", async () => {
  const f = fixture();
  await f.service.initialize();
  const added = await f.service.add(
    { name: "Primary", address: "lan:8890", backendHint: "unsloth" },
    ["coder"],
  );
  const id = added.servers[0]!.id;
  assert.equal(added.servers[0]?.backend, "unsloth");
  const autoOnline = await f.service.edit(id, {
    name: "Primary",
    address: "lan:8890",
  });
  assert.equal(autoOnline.servers[0]?.backendHint, undefined);
  assert.equal(autoOnline.servers[0]?.backend, "llamacpp");
  await f.service.preference(
    { serverID: id, modelID: "coder" },
    { override: { tools: true } },
  );
  const clearedOverride = await f.service.preference(
    { serverID: id, modelID: "coder" },
    { override: {} },
  );
  assert.equal("coder" in clearedOverride.servers[0]!.overrides, false);
  await f.service.edit(id, {
    name: "Primary",
    address: "lan:8890",
    backendHint: "unsloth",
  });
  f.catalogs.set("8890", null);
  const autoOffline = await f.service.edit(id, {
    name: "Renamed Offline",
    address: "lan:8890",
  });
  assert.equal(autoOffline.servers[0]?.name, "Renamed Offline");
  assert.equal(autoOffline.servers[0]?.backendHint, undefined);
});
test("slow refresh does not block concurrent reads/preferences, and clear + authorization stay consistent", async () => {
  const f = fixture();
  let releaseRefresh!: () => void;
  let refreshStarted!: () => void;
  const started = new Promise<void>((r) => {
    refreshStarted = r;
  });
  const gate = new Promise<void>((r) => {
    releaseRefresh = r;
  });
  let slowMode = false;
  const slowService = new LocalLLMService(
    f.storage,
    f.reload,
    {
      fetch: async (url) => {
        if (slowMode && String(url).endsWith("/v1/models")) {
          refreshStarted();
          await gate;
        }
        return String(url).endsWith("/v1/models")
          ? Response.json({ data: [{ id: "coder" }] })
          : Response.json({}, { status: 404 });
      },
    },
    { LAN_KEY: "private-secret" },
  );
  await slowService.initialize();
  const added = await slowService.add(
    { name: "Primary", address: "lan:8890", apiKeyEnv: "LAN_KEY" },
    ["coder"],
  );
  const server = added.servers[0]!;
  assert.equal(await slowService.authorization("anthropic"), undefined);
  assert.equal(
    await slowService.authorization(providerID(server)),
    "Bearer private-secret",
  );
  slowMode = true;
  const refreshing = slowService.refresh(server.id);
  await started;
  // Must resolve immediately while refresh is awaiting network I/O.
  const fav = await slowService.preference(
    { serverID: server.id, modelID: "coder" },
    { favorite: true },
  );
  assert.deepEqual(fav.servers[0]?.favorites, ["coder"]);
  releaseRefresh();
  const afterRefresh = await refreshing;
  assert.deepEqual(afterRefresh.servers[0]?.favorites, ["coder"]);
  const wiped = await slowService.clear();
  assert.equal(wiped.servers.length, 0);
});
test("direct API key is stored separately from registry, injected on requests/refresh, preserved on rename, and cleared on remove", async () => {
  const store = new Map<string, unknown>();
  const authSeen: (string | null)[] = [];
  const service = new LocalLLMService(
    {
      get: async (k) => structuredClone(store.get(k)),
      set: async (k, v) => {
        store.set(k, structuredClone(v));
      },
      remove: async (k) => {
        store.delete(k);
      },
    },
    async () => {},
    {
      fetch: async (url, init) => {
        const headers = new Headers(init?.headers);
        authSeen.push(headers.get("authorization"));
        return String(url).endsWith("/v1/models")
          ? Response.json({ data: [{ id: "coder" }] })
          : Response.json({}, { status: 404 });
      },
    },
  );
  await service.initialize();
  const added = await service.add(
    { name: "Direct", address: "lan:8890", apiKey: "sk-direct-secret-123" },
    ["coder"],
  );
  const server = added.servers[0]!;
  assert.equal(server.hasApiKey, true);
  assert.equal(JSON.stringify(added).includes("sk-direct-secret-123"), false);
  assert.equal(
    JSON.stringify(providers(added)).includes("sk-direct-secret-123"),
    false,
  );
  assert.equal(
    await service.authorization(providerID(server)),
    "Bearer sk-direct-secret-123",
  );
  assert.ok(authSeen.includes("Bearer sk-direct-secret-123"));
  // Renaming preserves saved direct key without re-entering it.
  const renamed = await service.edit(server.id, {
    name: "Direct Renamed",
    address: "lan:8890",
  });
  assert.equal(renamed.servers[0]?.hasApiKey, true);
  assert.equal(
    await service.authorization(providerID(server)),
    "Bearer sk-direct-secret-123",
  );
  // Explicit clearApiKey removes auth and deletes stored secret.
  const clearedAuth = await service.edit(server.id, {
    name: "Direct Open",
    address: "lan:8890",
    clearApiKey: true,
  });
  assert.equal(clearedAuth.servers[0]?.hasApiKey, undefined);
  assert.equal(await service.authorization(providerID(server)), undefined);
  assert.equal(store.has("secrets"), false);
  // Adding a key back and removing the server cleans up its secret.
  await service.edit(server.id, {
    name: "Direct Again",
    address: "lan:8890",
    apiKey: "sk-second-secret",
  });
  assert.equal(store.has("secrets"), true);
  await service.remove(server.id);
  assert.equal(store.has("secrets"), false);
});
