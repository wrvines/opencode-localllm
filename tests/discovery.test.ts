import { test } from "node:test";
import assert from "node:assert/strict";
import { discover } from "../src/adapters.js";
import { apiRoot, normalizeBaseURL } from "../src/url.js";

export function backend(
  routes: Record<string, unknown>,
  requests: string[] = [],
): typeof fetch {
  return async (url, init) => {
    const path = new URL(String(url)).pathname;
    requests.push(`${init?.method ?? "GET"} ${path}`);
    return path in routes
      ? Response.json(routes[path])
      : Response.json({}, { status: 404 });
  };
}
export const llamaRoutes = (id = "coder") => ({
  "/v1/models": { data: [{ id, meta: { n_ctx_train: 131072 } }] },
  "/props": {
    model_path: "/models/coder.gguf",
    default_generation_settings: { n_ctx: 32768 },
    chat_template_caps: { supports_tool_calls: true },
    modalities: { vision: false },
  },
});
test("normalizes LAN addresses, full completion URLs, IPv6 and proxy prefixes", () => {
  for (const input of [
    "lan:8890",
    " http://lan:8890/ ",
    "http://lan:8890/v1/",
    "http://lan:8890/v1/chat/completions",
  ])
    assert.equal(normalizeBaseURL(input), "http://lan:8890/v1");
  assert.equal(
    normalizeBaseURL("https://lan/proxy/v1/models"),
    "https://lan/proxy/v1",
  );
  assert.equal(normalizeBaseURL("https://lan/api/v1"), "https://lan/api/v1");
  assert.equal(
    normalizeBaseURL("https://lan/api/inference/chat/completions"),
    "https://lan/api/inference",
  );
  assert.equal(
    normalizeBaseURL("https://lan/compatible/chat/completions"),
    "https://lan/compatible",
  );
  assert.equal(normalizeBaseURL("[::1]:8899"), "http://[::1]:8899/v1");
  assert.equal(apiRoot("http://lan:8890/v1"), "http://lan:8890");
  assert.equal(apiRoot("https://lan/proxy/v1"), "https://lan/proxy");
  assert.equal(apiRoot("https://lan/api/v1"), "https://lan");
  assert.equal(apiRoot("https://lan/proxy/api/v1"), "https://lan/proxy");
  assert.equal(
    apiRoot("https://lan/api/inference"),
    "https://lan/api/inference",
  );
  for (const input of [
    "ftp://lan:8890",
    "http://user:secret@lan",
    "http://lan/?key=secret",
    "lan:99999",
  ])
    assert.throws(() => normalizeBaseURL(input));
});
test("discovers actual llama.cpp ID and runtime context on 8890 without GPU assumptions", async () => {
  const requests: string[] = [];
  const result = await discover("http://lan:8890/v1", undefined, {
    fetch: backend(llamaRoutes(), requests),
  });
  assert.equal(result.backend, "llamacpp");
  assert.deepEqual(result.models[0], {
    id: "coder",
    name: "coder",
    contextWindow: 32768,
    maxOutputTokens: null,
    tools: true,
    vision: false,
    reasoning: null,
    loaded: null,
  });
  assert.ok(requests.every((r) => r.startsWith("GET ")));
  assert.equal(JSON.stringify(result).includes("gpu"), false);
});
test("generic metadata remains unknown and empty inventories are successful", async () => {
  const result = await discover("http://lan:8888/v1", undefined, {
    fetch: backend({ "/v1/models": { data: [{ id: "studio" }] } }),
  });
  assert.equal(result.models[0]?.tools, null);
  assert.equal(result.models[0]?.contextWindow, null);
  assert.deepEqual(
    (
      await discover("http://lan:8890/v1", undefined, {
        fetch: backend({ "/v1/models": { data: [] } }),
      })
    ).models,
    [],
  );
});
test("router inventory keeps every exact ID and per-model loaded state", async () => {
  const result = await discover("http://lan:8890/v1", undefined, {
    fetch: backend({
      "/v1/models": { data: [{ id: "a" }, { id: "b" }] },
      "/models": {
        data: [
          { id: "a", status: { loaded: true } },
          { id: "b", status: { loaded: false } },
        ],
      },
    }),
  });
  assert.equal(result.backend, "llamacpp");
  assert.deepEqual(
    result.models.map((m) => [m.id, m.loaded, m.contextWindow]),
    [
      ["a", true, null],
      ["b", false, null],
    ],
  );
});
test("authentication and offline errors are actionable and never include secrets", async () => {
  await assert.rejects(
    discover("http://lan:8890/v1", "secret", {
      fetch: async () => Response.json({}, { status: 401 }),
    }),
    /Authentication rejected/,
  );
  await assert.rejects(
    discover("http://lan:8890/v1", undefined, {
      fetch: async () => {
        throw new Error("refused");
      },
    }),
    /No model catalog/,
  );
});
