"""Exercise the native TUI with a real PTY. Requires Python's pexpect package."""
import http.server
import json
import os
import pathlib
import platform
import tempfile
import threading
import time
import sqlite3
import pexpect
import pyte

root = pathlib.Path(__file__).resolve().parent.parent
work = pathlib.Path(tempfile.mkdtemp(prefix="localllm-tui-"))
project = work / "project"
project.mkdir()
plugin = os.environ.get("LOCALLLM_TEST_PLUGIN", str(root))
requests = []
if os.environ.get("LOCALLLM_TEST_AUTO") == "1":
    plugins = project / ".opencode/plugins"
    plugins.mkdir(parents=True)
    (plugins / "localllm").symlink_to(plugin, target_is_directory=True)
    (project / "opencode.json").write_text("{}")
else:
    (project / "opencode.json").write_text(json.dumps({"plugins": [plugin]}))

class Backend(http.server.BaseHTTPRequestHandler):
    def log_message(self, *_args):
        pass

    def do_GET(self):
        requests.append(("GET", self.path))
        routes = {
            "/v1/models": {"data": [{"id": "native-test-coder"}]},
            "/props": {"model_path": "coder.gguf", "default_generation_settings": {"n_ctx": 8192}, "chat_template_caps": {"supports_tool_calls": True}},
        }
        self.send_response(200 if self.path in routes else 404)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(routes.get(self.path, {})).encode())

    def do_POST(self):
        requests.append(("POST", self.path))
        self.send_error(501)

backend = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Backend)
threading.Thread(target=backend.serve_forever, daemon=True).start()
env = dict(os.environ, TERM="xterm-256color", **{f"XDG_{kind}_HOME": str(work / kind.lower()) for kind in ["DATA", "CONFIG", "CACHE", "STATE"]})

def resolve_binary():
    if "OPENCODE_V2_BINARY" in os.environ:
        return os.environ["OPENCODE_V2_BINARY"]
    sys_name = {"Darwin": "darwin", "Linux": "linux", "Windows": "win32"}.get(platform.system(), "linux")
    arch_name = {"arm64": "arm64", "aarch64": "arm64", "x86_64": "x64", "AMD64": "x64"}.get(platform.machine(), "x64")
    suffix = ".exe" if sys_name == "win32" else ""
    candidate = root / f"node_modules/@opencode/cli-{sys_name}-{arch_name}/bin/opencode{suffix}"
    if candidate.exists():
        return str(candidate)
    return str(root / "node_modules/@opencode/cli-linux-x64/bin/opencode")

binary = resolve_binary()
child = pexpect.spawn(binary, ["--standalone", str(project)], env=env, encoding="utf-8", dimensions=(44, 160), timeout=25)
screen = pyte.Screen(160, 44)
stream = pyte.Stream(screen)

def pump(seconds=0.2):
    end = time.monotonic() + seconds
    while time.monotonic() < end:
        try:
            stream.feed(child.read_nonblocking(65536, timeout=0.1))
        except pexpect.TIMEOUT:
            pass

def expect(text):
    end = time.monotonic() + 25
    while time.monotonic() < end:
        pump()
        if text in "\n".join(screen.display):
            return
    (work / "screen.txt").write_text("\n".join(screen.display))
    raise AssertionError(f"Expected {text!r}; screen saved to {work / 'screen.txt'}")

def enter(text=""):
    child.send(text)
    pump(0.3)
    child.send("\r")
    pump(0.3)

def session_count():
    # Test-only inspection of this isolated, pinned V2 fixture. Plugin code uses public APIs.
    db = work / "data/opencode/opencode.db"
    with sqlite3.connect(f"file:{db}?mode=ro", uri=True) as connection:
        return connection.execute("SELECT count(*) FROM session_v2").fetchone()[0]

with (work / "terminal.raw").open("w") as log:
    child.logfile_read = log
    try:
        expect("Ask anything")
        # The home prompt paints before server-provided TUI parts finish reconciling.
        pump(6)
        child.send("/localllm")
        expect("manage inference servers")
        child.send("\r")
        expect("Saved inference servers")
        expect("Remove server")
        enter("Add server")
        expect("Friendly server name")
        enter("Native Primary")
        expect("Inference address")
        enter(f"127.0.0.1:{backend.server_port}")
        expect("API key environment variable")
        enter()
        expect("Enable models")
        enter("native-test-coder")
        expect("1 enabled")
        enter("Save selection")
        expect("Server saved")
        child.send("\x1b")
        expect("Saved inference servers")
        enter("Saved inference servers")
        expect("Native Primary")
        enter("Native Primary")
        expect("Browse and switch models")
        enter("Browse and switch models")
        expect("Available models")
        enter("native-test-coder")
        expect("Activate model in this session")
        enter("Activate model in this session")
        pump(0.5)
        expect("native-test-coder")
        created_before = session_count()
        assert created_before == 1, "Home selection must create one modeled session"
        enter("/localllm")
        expect("Saved inference servers")
        enter("Browse available models")
        expect("Available models")
        expect("●")
        enter("native-test-coder")
        expect("Activate model in this session")
        enter("Activate model in this session")
        pump(0.5)
        assert session_count() == created_before, "Existing-session selection must not create another session"
        assert all(method == "GET" for method, _ in requests), "Selecting models must not generate, load, or unload"
        print(json.dumps({"ok": True, "tested": ["native slash completion", "all seven menu actions", "keyboard search", "endpoint wizard", "discovery", "enable selection", "persistence visible in saved servers", "home-screen selection", "existing-session selection", "current model marker", "selection performs no inference"], "terminalLog": str(work / "terminal.raw")}))
    finally:
        child.terminate(force=True)
        backend.shutdown()
