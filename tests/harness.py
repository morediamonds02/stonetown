"""Wspolne narzedzia testow Stone Town. Testy nie zmieniaja plikow gry ani nie lacza sie z siecia."""
import atexit, contextlib, datetime, functools, http.server, io, json, os, shutil, socketserver, subprocess, tarfile, tempfile, threading
from playwright.sync_api import sync_playwright

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# starsze wydania, z ktorymi sprawdzamy zgodnosc zapisu (pobierane z historii gita)
VERSIONS = {"main": "15ee8057253c3f2c13086c823ed5b1f5e32b009f",   # opublikowana (etap 6)
            "awaryjna": "etap-8-0-awaryjna",  # main + odczyt nowych zapisow
            "poprzednia": "8bd05f0256f381c69e1ddb64ffad034f29ccbe96",  # przed punktem 8
            "v72": "origin/kopia-v72",
            "v73": "origin/kopia-v73"}
T0 = datetime.datetime(2026, 6, 10, 12, 0, 0)

class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(*a): pass

class _Server(socketserver.ThreadingTCPServer):
    daemon_threads = True

def _serve(path):
    srv = _Server(("127.0.0.1", 0), functools.partial(_Quiet, directory=path))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv

class Env:
    """Wszystkie wersje gry pod jednym adresem, wiec dziela localStorage jak na GitHub Pages."""
    def __init__(self, pw):
        self.root = tempfile.mkdtemp(prefix="stonetown-test-")
        atexit.register(shutil.rmtree, self.root, ignore_errors=True)
        self._export(None, "now")
        for name, ref in VERSIONS.items():
            self._export(ref, name)
        self.url = "http://127.0.0.1:%d/" % _serve(self.root).server_address[1]
        self.pw = pw
        self.browser = pw.chromium.launch()
        self.errors = []

    def _export(self, ref, name):
        dst = os.path.join(self.root, name)
        if ref is None:  # biezace pliki robocze
            shutil.copytree(REPO, dst, ignore=shutil.ignore_patterns(".git", "tests", "__pycache__"))
            return
        if subprocess.run(["git", "-C", REPO, "rev-parse", "--verify", "-q", ref], capture_output=True).returncode:
            ref = "origin/" + ref
        data = subprocess.run(["git", "-C", REPO, "archive", ref], capture_output=True, check=True).stdout
        with tarfile.open(fileobj=io.BytesIO(data)) as tar:
            tar.extractall(dst, filter="data")

    @contextlib.contextmanager
    def game(self, ver="now", save=None, at=T0, tz="Europe/Warsaw"):
        """Uruchamia gre na emulowanym telefonie. save: slownik albo tekst wstawiany raz do stonetown3."""
        ctx = self.browser.new_context(**self.pw.devices["Pixel 7"], timezone_id=tz)
        ctx.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())
        ctx.add_init_script("(function(){var a=12345;Math.random=function(){a=(a*16807)%2147483647;return a/2147483647}})();")
        if save is not None:
            raw = save if isinstance(save, str) else json.dumps(save)
            ctx.add_init_script("if(!localStorage.getItem('seeded')){localStorage.setItem('seeded','1');"
                                "localStorage.setItem('stonetown3',%s)}" % json.dumps(raw))
        page = ctx.new_page()
        page.on("pageerror", lambda e: self.errors.append("%s: %s" % (ver, e)))
        page.on("console", lambda m: self.errors.append("%s: %s" % (ver, m.text))
                if m.type == "error" and "ERR_FAILED" not in m.text else None)
        page.clock.install(time=at)
        page.clock.pause_at(at + datetime.timedelta(seconds=1))
        try:
            self.go(page, ver)
            yield page
        finally:
            ctx.close()

    def go(self, page, ver="now"):
        page.goto(self.url + ver + "/index.html")
        page.clock.run_for(1500)

def ms(t=T0):
    return int(t.timestamp() * 1000)

def state(lvl=10, plots=(), **kw):
    """Sztuczny zapis testowy (zadnych danych prawdziwych graczy)."""
    d = dict(saveVersion=1, stone=100000, wood=100000, food=100000, energy=50, wall=0, mine=3, mill=4, farm=4,
             army=10, gems=100, barracks=0, tower=0, plots=list(plots) + [0] * (105 - len(plots)),
             owned=["%d,7" % i for i in range(3, 12)], grid=1, lvl=lvl, xp=0, wip={}, bubbleAt={},
             pending=dict(food=0, wood=0, stone=0, mins=0), nextAtk=ms() + 10**10, lastSeen=ms(), maxOwned=9)
    d.update(kw)
    return d

def raw(page, key="stonetown3"):
    return page.evaluate("k=>localStorage.getItem(k)", key)

def saved(page):
    return json.loads(raw(page))

def recovery_screen(page):
    return page.evaluate("!!document.getElementById('ssBox')")

def check(cond, msg):
    if not cond:
        raise AssertionError(msg)

def eq(got, want, what):
    check(got == want, "%s: jest %r, powinno byc %r" % (what, got, want))

# rejestr testow
TESTS = []

def test(fn):
    TESTS.append((fn, None))
    return fn

def known_bug(point):
    """Test opisuje POPRAWNE zachowanie, ktorego jeszcze nie ma. point = numer punktu planu 8.0."""
    def wrap(fn):
        TESTS.append((fn, point))
        return fn
    return wrap
