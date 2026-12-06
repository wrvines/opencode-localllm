import { test } from "node:test";
import assert from "node:assert/strict";
import { discover } from "../src/adapters.js";

function mock(
  routes: Record<string, unknown>,
  calls: string[] = [],
): typeof fetch {
  return async (url, init) => {
    const path = new URL(String(url)).pathname;
    calls.push(`${init?.method} ${path}`);
    return path in routes
      ? Response.json(routes[path])
      : Response.json({}, { status: 404 });
  };
}
test("Unsloth Studio identifies via native catalog ownership and keeps per-model runtime metadata", async () => {
  const found = await discover("http://lan:8888/v1", undefined, {
    fetch: mock({
      "/v1/models": {
        data: [
          {
            id: "studio-coder",
            owned_by: "unsloth-studio",
            context_length: 8192,
            loaded: true,
          },
          { id: "other", owned_by: "unsloth-studio", loaded: false },
        ],
      },
    }),
  });
  assert.equal(found.backend, "unsloth");
  assert.deepEqual(
    found.models.map((m) => [m.id, m.contextWindow, m.loaded, m.tools]),
    [
      ["studio-coder", 8192, true, null],
      ["other", null, false, null],
    ],
  );
});
test("ports, aliases and weight publishers do not identify backend or GPU layout", async () => {
  const found = await discover("http://lan:8888/v1", undefined, {
    fetch: mock({
      "/v1/models": { data: [{ id: "unsloth/coder", owned_by: "unsloth" }] },
    }),
  });
  assert.equal(found.backend, "openai");
  assert.equal(found.models[0]?.loaded, null);
});
test("llama.cpp router includes unloaded native catalog entries without reload or props-for-model calls", async () => {
  const calls: string[] = [];
  const found = await discover("http://lan:8890/v1", undefined, {
    fetch: mock(
      {
        "/v1/models": { data: [{ id: "loaded", meta: { n_ctx_train: 8192 } }] },
        "/models": {
          data: [
            {
              id: "loaded",
              status: { value: "loaded" },
              architecture: { input_modalities: ["text", "image"] },
            },
            {
              id: "cold",
              status: { value: "unloaded" },
              architecture: { input_modalities: ["text", "image"] },
            },
          ],
        },
      },
      calls,
    ),
  });
  assert.equal(found.backend, "llamacpp");
  assert.deepEqual(
    found.models.map((m) => [m.id, m.loaded]),
    [
      ["loaded", true],
      ["cold", false],
    ],
  );
  assert.equal(found.models[1]?.vision, true);
  assert.equal(found.models[0]?.vision, true);
  assert.ok(calls.every((c) => c.startsWith("GET ") && !c.includes("?")));
});
test("Ollama reads tools/thinking/vision and loaded runtime context without generating or loading", async () => {
  const calls: string[] = [];
  const found = await discover("http://lan:11434/v1", undefined, {
    fetch: mock(
      {
        "/v1/models": { data: [{ id: "coder:latest" }] },
        "/api/tags": { models: [{ model: "coder:latest", name: "Coder" }] },
        "/api/ps": {
          models: [{ model: "coder:latest", context_length: 8192 }],
        },
        "/api/show": {
          capabilities: ["completion", "tools", "thinking"],
          model_info: {
            "general.architecture": "qwen",
            "qwen.context_length": 131072,
          },
        },
      },
      calls,
    ),
  });
  assert.equal(found.backend, "ollama");
  assert.deepEqual(found.models[0], {
    id: "coder:latest",
    name: "Coder",
    tools: true,
    reasoning: true,
    vision: false,
    contextWindow: 8192,
    maxOutputTokens: null,
    loaded: true,
  });
  assert.deepEqual(
    calls.filter((c) => c.startsWith("POST")),
    ["POST /api/show"],
  );
});
test("Ollama missing optional metadata stays unknown; empty native catalogs remain valid", async () => {
  const found = await discover("http://lan:11434/v1", undefined, {
    fetch: mock({ "/api/tags": { models: [{ model: "coder" }] } }),
  });
  assert.equal(found.backend, "ollama");
  assert.equal(found.models[0]?.tools, null);
  assert.equal(found.models[0]?.loaded, null);
  assert.deepEqual(
    (
      await discover("http://lan:11434/v1", undefined, {
        fetch: mock({ "/api/tags": { models: [] } }),
      })
    ).models,
    [],
  );
});
test("unloaded Ollama models use configured num_ctx rather than training context", async () => {
  const routes = {
    "/api/tags": { models: [{ model: "coder" }] },
    "/api/show": {
      parameters: "temperature 0.7\nnum_ctx 2048\n",
      model_info: {
        "general.architecture": "qwen",
        "qwen.context_length": 131072,
      },
    },
  };
  const found = await discover("http://lan:11434/v1", undefined, {
    fetch: mock(routes),
  });
  assert.equal(found.models[0]?.contextWindow, 2048);
  const unknown = await discover("http://lan:11434/v1", undefined, {
    fetch: mock({
      ...routes,
      "/api/show": {
        model_info: {
          "general.architecture": "qwen",
          "qwen.context_length": 131072,
        },
      },
    }),
  });
  assert.equal(unknown.models[0]?.contextWindow, null);
});
test("malformed model rows are rejected rather than treated as an empty inventory", async () => {
  await assert.rejects(
    discover("http://lan:8890/v1", undefined, {
      fetch: mock({ "/v1/models": { data: [{ id: 42 }] } }),
    }),
    /malformed model catalog/,
  );
});
test("cancellation during optional probes cannot fall back to a cached catalog", async () => {
  const controller = new AbortController();
  await assert.rejects(
    discover("http://lan:8890/v1", undefined, {
      signal: controller.signal,
      fetch: async (url) => {
        if (String(url).endsWith("/v1/models"))
          return Response.json({ data: [{ id: "coder" }] });
        controller.abort();
        throw new Error("cancelled");
      },
    }),
    /cancelled/,
  );
});
test("SGLang detection precedes its lossy Ollama shim and supports legacy metadata paths", async () => {
  const found = await discover("http://lan:30000/v1", undefined, {
    fetch: mock({
      "/v1/models": { data: [{ id: "alias", max_model_len: 32768 }] },
      "/get_model_info": {
        model_path: "/weights/coder",
        is_generation: true,
        has_image_understanding: true,
      },
      "/get_server_info": { reasoning_parser: "qwen3" },
      "/api/tags": { models: [{ model: "bad-alias" }] },
    }),
  });
  assert.equal(found.backend, "sglang");
  assert.equal(found.models[0]?.id, "alias");
  assert.equal(found.models[0]?.vision, true);
  assert.equal(found.models[0]?.reasoning, true);
});
test("LM Studio metadata filters embeddings and does not invent absent loaded state", async () => {
  const found = await discover("http://lan:1234/v1", undefined, {
    fetch: mock({
      "/api/v1/models": {
        models: [
          { key: "embedding", type: "embedding" },
          {
            key: "coder",
            display_name: "Local Coder",
            type: "llm",
            max_context_length: 32768,
            capabilities: { trained_for_tool_use: true, reasoning: false },
            loaded_instances: [{ config: { context_length: 8192 } }],
          },
          { key: "vision", type: "vlm" },
        ],
      },
    }),
  });
  assert.equal(found.backend, "lmstudio");
  assert.equal(found.models.length, 2);
  assert.equal(found.models[0]?.contextWindow, 8192);
  assert.equal(found.models[0]?.tools, true);
  assert.equal(found.models[1]?.loaded, null);
  assert.equal(found.models[1]?.vision, true);
});
test("vLLM needs version plus context metadata; unrelated version endpoints remain generic", async () => {
  const routes = {
    "/version": { version: "0.11" },
    "/v1/models": { data: [{ id: "coder", max_model_len: 16384 }] },
  };
  const found = await discover("http://lan:8000/v1", undefined, {
    fetch: mock(routes),
  });
  assert.equal(found.backend, "vllm");
  assert.equal(found.models[0]?.vision, null);
  assert.equal(
    (
      await discover("http://lan:8000/v1", undefined, {
        fetch: mock({ ...routes, "/v1/models": { data: [{ id: "coder" }] } }),
      })
    ).backend,
    "openai",
  );
});
test("reverse-proxy prefixes are preserved for every probe", async () => {
  const found = await discover("https://lan/proxy/v1", undefined, {
    fetch: mock({ "/proxy/v1/models": { data: [{ id: "exact/id" }] } }),
  });
  assert.equal(found.models[0]?.id, "exact/id");
  const custom = await discover("https://lan/api/inference", undefined, {
    fetch: mock({
      "/api/inference/models": {
        data: [{ id: "studio", owned_by: "unsloth-studio" }],
      },
    }),
  });
  assert.equal(custom.backend, "unsloth");
});
test("discovery respects cancellation and limits response body size", async () => {
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    discover("http://lan:8890/v1", undefined, {
      signal: controller.signal,
      fetch: async (_url, init) => {
        init?.signal?.throwIfAborted();
        return Response.json({});
      },
    }),
    /cancelled/,
  );
  await assert.rejects(
    discover("http://lan:8890/v1", undefined, {
      fetch: async () => new Response(" ".repeat(4 * 1024 * 1024 + 1)),
    }),
    /4 MiB/,
  );
  await assert.rejects(
    discover("http://lan:8890/v1", undefined, {
      fetch: async () => {
        throw new TypeError("fetch failed", {
          cause: new Error("unexpected redirect"),
        });
      },
    }),
    /redirect/i,
  );
});
test("api/v1 base URLs do not double-prefix native probes and 401 short-circuits extra probes", async () => {
  const calls: string[] = [];
  const found = await discover("https://lan/api/v1", undefined, {
    fetch: mock(
      {
        "/api/v1/models": {
          models: [{ key: "coder", type: "llm", max_context_length: 8192 }],
        },
      },
      calls,
    ),
  });
  assert.equal(found.backend, "lmstudio");
  assert.ok(calls.every((c) => !c.includes("/api/api/")));
  const authCalls: string[] = [];
  await assert.rejects(
    discover("http://lan:8890/v1", "bad-key", {
      fetch: async (url) => {
        authCalls.push(new URL(String(url)).pathname);
        return Response.json({}, { status: 401 });
      },
    }),
    /Authentication rejected/,
  );
  assert.deepEqual(authCalls, ["/v1/models"]);
});
test("Ollama filters embedding-only models and fails cleanly when discovery deadline expires mid-show", async () => {
  const found = await discover("http://lan:11434/v1", undefined, {
    fetch: mock({
      "/api/tags": {
        models: [{ model: "nomic-embed-text" }, { model: "coder:latest" }],
      },
      "/api/show": { capabilities: ["embedding"] },
    }),
  });
  assert.equal(found.backend, "ollama");
  assert.deepEqual(found.models, []);
  await assert.rejects(
    discover("http://lan:11434/v1", undefined, {
      timeoutMs: 40,
      fetch: async (url, init) => {
        const path = new URL(String(url)).pathname;
        if (path === "/api/tags")
          return Response.json({ models: [{ model: "coder" }] });
        if (path === "/api/show") {
          await new Promise((resolve, reject) => {
            const t = setTimeout(resolve, 200);
            init?.signal?.addEventListener("abort", () => {
              clearTimeout(t);
              reject(new Error("aborted"));
            });
          });
        }
        return Response.json({}, { status: 404 });
      },
    }),
    /timed out/,
  );
});
