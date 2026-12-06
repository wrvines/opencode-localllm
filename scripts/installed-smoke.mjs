import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { cp, mkdtemp, mkdir, writeFile, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { createServer } from "node:http";
import { OpenCode } from "@opencode/client";
import { LocalLLM } from "../dist/rpc.js";

function resolveBinary(rootDir) {
  if (process.env.OPENCODE_V2_BINARY) return process.env.OPENCODE_V2_BINARY;
  const suffix = process.platform === "win32" ? ".exe" : "";
  const candidate = join(
    rootDir,
    `node_modules/@opencode/cli-${process.platform}-${process.arch}/bin/opencode${suffix}`,
  );
  if (existsSync(candidate)) return candidate;
  return join(rootDir, "node_modules/@opencode/cli-linux-x64/bin/opencode");
}

const root = resolve(import.meta.dirname, "..");
const work = await mkdtemp(join(tmpdir(), "localllm-installed-"));
const npmCache = join(work, "npm-cache");
const project = join(work, "project");
await mkdir(project);
const tar = JSON.parse(
  execFileSync(
    "npm",
    ["--cache", npmCache, "pack", "--json", "--pack-destination", work],
    { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  ),
)[0].filename;
const install = join(work, "installed");
execFileSync(
  "npm",
  [
    "--cache",
    npmCache,
    "install",
    "--ignore-scripts",
    "--omit=dev",
    "--prefix",
    install,
    join(work, tar),
  ],
  { stdio: ["ignore", "pipe", "pipe"] },
);
const packageDir = join(install, "node_modules/opencode-localllm");
await writeFile(
  join(project, "opencode.json"),
  JSON.stringify({ plugins: [packageDir] }),
);
const configBefore = await readFile(join(project, "opencode.json"), "utf8");
const env = {
  ...process.env,
  XDG_DATA_HOME: join(work, "data"),
  XDG_CONFIG_HOME: join(work, "config"),
  XDG_CACHE_HOME: join(work, "cache"),
  XDG_STATE_HOME: join(work, "state"),
  LAN_TEST_KEY: "test-only-key",
};
const binary = resolveBinary(root);
let logs = "";
let child;
async function start() {
  logs = "";
  child = spawn(binary, ["serve", "--hostname", "127.0.0.1", "--port", "0"], {
    cwd: project,
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  const connection = await new Promise((done, reject) => {
    const timer = setTimeout(
      () => reject(new Error("OpenCode startup timed out")),
      30000,
    );
    const receive = (data) => {
      logs += data.toString();
      const url = logs.match(/server listening on (http:\/\/[^\s]+)/)?.[1];
      const password = logs.match(/server password ([^\s]+)/)?.[1];
      if (url && password) {
        clearTimeout(timer);
        done({ url, password });
      }
    };
    child.stdout.on("data", receive);
    child.stderr.on("data", receive);
    child.on("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`OpenCode exited: ${code}`));
    });
  });
  return OpenCode.make({
    baseUrl: connection.url,
    headers: {
      Authorization:
        "Basic " +
        Buffer.from(`opencode:${connection.password}`).toString("base64"),
      "x-opencode-directory": project,
    },
  });
}
async function stop() {
  if (!child || child.exitCode !== null) return;
  await new Promise((done) => {
    child.once("exit", done);
    child.kill("SIGTERM");
  });
}
const requests = [];
let primaryModelID = "coder";
const handle = async (req, res) => {
  const modelID = req.socket.localPort === port ? primaryModelID : "coder";
  requests.push({
    method: req.method,
    path: req.url,
    auth: req.headers.authorization,
    endpoint: req.socket.localPort,
  });
  if (req.url === "/v1/models") {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ data: [{ id: modelID }] }));
  } else if (req.url === "/props") {
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        model_path: "coder.gguf",
        default_generation_settings: { n_ctx: 8192 },
        chat_template_caps: { supports_tool_calls: true },
      }),
    );
  } else if (req.url === "/v1/chat/completions") {
    let body = "";
    for await (const chunk of req) body += chunk;
    const input = JSON.parse(body);
    if (input.stream) {
      res.setHeader("Content-Type", "text/event-stream");
      const chunk = (delta, finish_reason = null) => ({
        id: "test",
        object: "chat.completion.chunk",
        created: 1,
        model: modelID,
        choices: [{ index: 0, delta, finish_reason }],
      });
      res.end(
        `data: ${JSON.stringify(chunk({ role: "assistant", content: "local test response" }))}\n\ndata: ${JSON.stringify(chunk({}, "stop"))}\n\ndata: [DONE]\n\n`,
      );
    } else {
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          id: "test",
          object: "chat.completion",
          model: modelID,
          choices: [
            {
              index: 0,
              message: { role: "assistant", content: "local test response" },
              finish_reason: "stop",
            },
          ],
          usage: { prompt_tokens: 1, completion_tokens: 3, total_tokens: 4 },
        }),
      );
    }
  } else {
    res.statusCode = 404;
    res.end("{}");
  }
};
const backend = createServer(handle);
const secondary = createServer(handle);
await new Promise((done) => backend.listen(0, "127.0.0.1", done));
await new Promise((done) => secondary.listen(0, "127.0.0.1", done));
const port = backend.address().port;
const secondaryPort = secondary.address().port;
async function waitForPlugin(client, location) {
  for (let i = 0; i < 30; i++) {
    const loaded = await client.plugin.list({ location });
    if (JSON.stringify(loaded).includes("localllm")) return loaded;
    await new Promise((r) => setTimeout(r, 200));
  }
  return client.plugin.list({ location });
}
async function waitForRPC(api, location) {
  for (let i = 0; i < 30; i++) {
    try {
      return await api.list({}, { location });
    } catch (error) {
      if (error?.type !== "rpc.unavailable" || i === 29) throw error;
      await new Promise((r) => setTimeout(r, 200));
    }
  }
}
try {
  let client = await start();
  const api = client.rpc(LocalLLM);
  const loaded = await waitForPlugin(client, { directory: project });
  assert.ok(
    JSON.stringify(loaded).includes("localllm"),
    "installed package loads",
  );
  const initial = await waitForRPC(api, { directory: project });
  assert.equal(initial.servers.length, 0);
  const added = await api.add(
    {
      server: {
        name: "Primary",
        address: `127.0.0.1:${port}`,
        apiKeyEnv: "LAN_TEST_KEY",
      },
      enabled: ["coder"],
    },
    { location: { directory: project } },
  );
  const server = added.servers[0];
  const ref = { serverID: server.id, modelID: "coder" };
  const target = await api.resolve(ref, { location: { directory: project } });
  const models = await client.model.list({ location: { directory: project } });
  assert.ok(
    models.data.some(
      (m) => m.providerID === target.providerID && m.id === "coder",
    ),
  );
  const session = await client.session.create({
    location: { directory: project },
    model: { providerID: target.providerID, id: target.modelID },
  });
  await client.session.switchModel({
    sessionID: session.id,
    model: { providerID: target.providerID, id: "coder" },
  });
  await client.session.prompt({
    sessionID: session.id,
    text: "Reply with a short greeting.",
  });
  await client.experimental.session.wait({ sessionID: session.id });
  let history = await client.session.context({ sessionID: session.id });
  assert.ok(
    JSON.stringify(history).includes("local test response"),
    "registered model serves a real agent turn",
  );
  assert.ok(
    requests
      .filter((r) => r.path === "/v1/chat/completions")
      .every((r) => r.auth === "Bearer test-only-key"),
    "request hook applies environment credentials",
  );
  const pair = await api.add(
    {
      server: { name: "Independent", address: `127.0.0.1:${secondaryPort}` },
      enabled: ["coder"],
    },
    { location: { directory: project } },
  );
  const other = await api.resolve(
    { serverID: pair.servers[1].id, modelID: "coder" },
    { location: { directory: project } },
  );
  assert.notEqual(
    other.providerID,
    target.providerID,
    "duplicate model IDs are endpoint-scoped",
  );
  await client.session.switchModel({
    sessionID: session.id,
    model: { providerID: other.providerID, id: "coder" },
  });
  await client.session.prompt({
    sessionID: session.id,
    text: "Reply through the independent endpoint.",
  });
  await client.experimental.session.wait({ sessionID: session.id });
  assert.ok(
    requests.some(
      (r) => r.endpoint === secondaryPort && r.path === "/v1/chat/completions",
    ),
    "second endpoint serves the coding agent",
  );
  await client.session.switchModel({
    sessionID: session.id,
    model: { providerID: target.providerID, id: "coder" },
  });
  history = await client.session.context({ sessionID: session.id });
  const unrelated = await client.session.create({
    location: { directory: project },
    model: { providerID: other.providerID, id: "coder" },
  });
  const unrelatedBefore = await client.session.get({ sessionID: unrelated.id });
  primaryModelID = "replacement";
  const refreshed = await api.refresh(
    { serverID: server.id },
    { location: { directory: project } },
  );
  assert.equal(refreshed.servers[0].id, server.id);
  await api.enable(
    { serverID: server.id, enabled: ["replacement"] },
    { location: { directory: project } },
  );
  await client.session.switchModel({
    sessionID: session.id,
    model: { providerID: target.providerID, id: "replacement" },
  });
  const afterSwitch = await client.session.context({ sessionID: session.id });
  assert.deepEqual(
    afterSwitch.slice(0, history.length),
    history,
    "switch preserves every existing history entry",
  );
  assert.equal(afterSwitch.at(-1).type, "model-switched");
  assert.deepEqual(
    await client.session.get({ sessionID: unrelated.id }),
    unrelatedBefore,
    "refresh does not mutate unrelated sessions",
  );
  await new Promise((done) => secondary.close(done));
  const offline = await api.refresh({}, { location: { directory: project } });
  assert.equal(offline.servers[0].runtime.state, "online");
  assert.equal(offline.servers[1].runtime.state, "offline");
  assert.equal(offline.servers[1].models[0].id, "coder");
  await assert.rejects(
    api.probe(
      {
        name: "Private",
        address: `127.0.0.1:${port}`,
        apiKeyEnv: "MISSING_LAN_TEST_KEY",
      },
      { location: { directory: project } },
    ),
    (error) => error.message.includes("Set MISSING_LAN_TEST_KEY"),
  );
  assert.equal(
    await readFile(join(project, "opencode.json"), "utf8"),
    configBefore,
  );
  await stop();
  client = await start();
  const restored = await waitForRPC(client.rpc(LocalLLM), {
    directory: project,
  });
  assert.equal(restored.servers[0].id, server.id);
  assert.equal(restored.servers[0].models[0].id, "replacement");
  const otherProject = join(work, "other-project");
  await mkdir(otherProject);
  await writeFile(join(otherProject, "opencode.json"), configBefore);
  const optionsA = { location: { directory: project } };
  const optionsB = { location: { directory: otherProject } };
  const sharedAPI = client.rpc(LocalLLM);
  assert.equal(
    (await waitForRPC(sharedAPI, optionsB.location)).servers.length,
    2,
  );
  await Promise.all([
    sharedAPI.preference(
      {
        serverID: restored.servers[0].id,
        modelID: "replacement",
        favorite: true,
      },
      optionsA,
    ),
    sharedAPI.preference(
      { serverID: restored.servers[1].id, modelID: "coder", favorite: true },
      optionsB,
    ),
  ]);
  const sharedState = await sharedAPI.list({}, optionsA);
  assert.deepEqual(
    sharedState.servers.map((s) => s.favorites),
    [["replacement"], ["coder"]],
  );
  const cleared = await sharedAPI.clear({}, optionsA);
  assert.equal(cleared.servers.length, 0);
  await stop();
  // Verify native zero-JSON `opencode plugin add` / `remove` from a Git repo.
  const cliWork = join(work, "cli-plugin-flow");
  const gitRepo = join(cliWork, "repo");
  await mkdir(gitRepo, { recursive: true });
  await cp(join(root, "dist"), join(gitRepo, "dist"), { recursive: true });
  await cp(join(root, "package.json"), join(gitRepo, "package.json"));
  execFileSync("git", ["init", "-q"], { cwd: gitRepo });
  execFileSync("git", ["config", "user.email", "test@example.com"], {
    cwd: gitRepo,
  });
  execFileSync("git", ["config", "user.name", "Test"], { cwd: gitRepo });
  execFileSync("git", ["add", "."], { cwd: gitRepo });
  execFileSync("git", ["commit", "-qm", "init"], { cwd: gitRepo });
  const cliEnv = {
    ...process.env,
    XDG_DATA_HOME: join(cliWork, "data"),
    XDG_CONFIG_HOME: join(cliWork, "config"),
    XDG_CACHE_HOME: join(cliWork, "cache"),
    XDG_STATE_HOME: join(cliWork, "state"),
  };
  const spec = `git+file://${gitRepo}`;
  execFileSync(binary, ["plugin", "add", spec], {
    env: cliEnv,
    stdio: ["ignore", "pipe", "pipe"],
  });
  // Verify the CLI-installed plugin activates and serves RPC on a real server.
  const cliChild = spawn(
    binary,
    ["serve", "--hostname", "127.0.0.1", "--port", "0"],
    { cwd: cliWork, env: cliEnv, stdio: ["ignore", "pipe", "pipe"] },
  );
  try {
    let cliLogs = "";
    const cliConn = await new Promise((done, reject) => {
      const timer = setTimeout(
        () => reject(new Error("CLI smoke server timed out")),
        20000,
      );
      const onData = (chunk) => {
        cliLogs += chunk.toString();
        const url = cliLogs.match(/server listening on (http:\/\/[^\s]+)/)?.[1];
        const password = cliLogs.match(/server password ([^\s]+)/)?.[1];
        if (url && password) {
          clearTimeout(timer);
          done({ url, password });
        }
      };
      cliChild.stdout.on("data", onData);
      cliChild.stderr.on("data", onData);
      cliChild.on("exit", (code) => {
        clearTimeout(timer);
        reject(new Error(`CLI smoke server exited: ${code}`));
      });
    });
    const cliClient = OpenCode.make({
      baseUrl: cliConn.url,
      headers: {
        Authorization:
          "Basic " +
          Buffer.from(`opencode:${cliConn.password}`).toString("base64"),
        "x-opencode-directory": cliWork,
      },
    });
    await waitForPlugin(cliClient, { directory: cliWork });
    const cliList = await waitForRPC(cliClient.rpc(LocalLLM), {
      directory: cliWork,
    });
    assert.deepEqual(cliList.servers, []);
  } finally {
    if (cliChild.exitCode === null) {
      await new Promise((done) => {
        cliChild.once("exit", done);
        cliChild.kill("SIGTERM");
      });
    }
  }
  execFileSync(binary, ["plugin", "remove", spec], {
    env: cliEnv,
    stdio: ["ignore", "pipe", "pipe"],
  });
  console.log(
    JSON.stringify({
      ok: true,
      installedPackage: packageDir,
      project,
      tested: [
        "installed package loading",
        "provider registry",
        "agent inference on two endpoints",
        "duplicate model IDs",
        "environment auth",
        "native session switching",
        "refresh",
        "offline isolation",
        "actionable RPC errors",
        "history preservation",
        "unrelated session preservation",
        "persistence across restart",
        "settings preservation",
        "registry clear RPC",
        "zero-JSON CLI plugin add and remove",
      ],
    }),
  );
} catch (error) {
  // Never log generated server passwords or credential-bearing headers.
  console.error(String(error));
  console.error(
    logs.replace(/server password [^\s]+/g, "server password [redacted]"),
  );
  process.exitCode = 1;
} finally {
  await stop();
  await new Promise((done) => backend.close(done));
  if (secondary.listening) await new Promise((done) => secondary.close(done));
}
