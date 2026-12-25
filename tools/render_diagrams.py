"""Draw the diagrams of the documentation.

    python -I -X utf8 tools/render_diagrams.py [--mermaid <folder>] [--all]

A page writes a diagram as a ```mermaid block. The site shows a drawing of it,
so no page loads a script and the drawing follows the light and the dark
scheme. This script finds the blocks in wiki/ and wiki-embedded/, draws those
that have no drawing yet and writes them to tools/diagrams/<key>.svg, where
tools/docs_hooks.py takes them from. Drawings nothing names any more go. A
diagram that the site shows as a map (docs_hooks.py) needs no drawing. One that
comes out wider than the page is drawn again in closer and in turned forms, and
the first that fits stays, or else the narrowest.

It draws with Microsoft Edge and with Mermaid's ES modules from this PC. The
copy that comes with Visual Studio Code is found by itself.
"""

from __future__ import annotations

import argparse
import glob
import http.server
import json
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import threading

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from docs_hooks import DIAGRAMS, MERMAID, ROOT, diagram_key, diagram_map  # noqa: E402

EDGE = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"]
CODE = "C:/Program Files/Microsoft VS Code/*/resources/app/extensions/mermaid-markdown-features/webview-out"

# Mermaid mixes its own shades from what it is given, so each color here is
# one nobody else uses, and becomes the style sheet's token in the drawing.
TOKENS = {
    "#010203": "var(--pf-raised)",      # a box
    "#020304": "var(--pf-line)",        # its edge
    "#030405": "var(--pf-text-1)",      # its words
    "#040506": "var(--pf-text-3)",      # a line
    "#050607": "var(--pf-text-2)",      # the words on a line
    "#060708": "var(--pf-page)",        # a group
    "#070809": "var(--pf-line-soft)",   # the edge of a group
    "#08090a": "var(--pf-card)",        # behind the words on a line
}
VARIABLES = {
    "darkMode": False, "fontFamily": "Segoe UI Variable Text, Segoe UI, system-ui, sans-serif", "fontSize": "14px",
    "background": "#08090a", "primaryColor": "#010203", "primaryBorderColor": "#020304", "primaryTextColor": "#030405",
    "secondaryColor": "#010203", "secondaryBorderColor": "#020304", "secondaryTextColor": "#030405",
    "tertiaryColor": "#060708", "tertiaryBorderColor": "#070809", "tertiaryTextColor": "#030405",
    "lineColor": "#040506", "textColor": "#050607", "mainBkg": "#010203", "nodeBorder": "#020304", "nodeTextColor": "#030405",
    "clusterBkg": "#060708", "clusterBorder": "#070809", "titleColor": "#050607", "edgeLabelBackground": "#08090a",
    "actorBkg": "#010203", "actorBorder": "#020304", "actorTextColor": "#030405", "actorLineColor": "#070809",
    "signalColor": "#040506", "signalTextColor": "#050607", "labelBoxBkgColor": "#010203", "labelBoxBorderColor": "#020304",
    "labelTextColor": "#030405", "loopTextColor": "#050607", "noteBkgColor": "#010203", "noteBorderColor": "#020304",
    "noteTextColor": "#030405", "activationBkgColor": "#010203", "activationBorderColor": "#020304", "sequenceNumberColor": "#030405",
}

PAGE = """<!doctype html><meta charset="utf-8"><body><script type="module">
const done = async out => { await fetch('/result', { method: 'POST', body: JSON.stringify(out) }); };
try {
  const job = await (await fetch('/job')).json();
  let mermaid;
  for (const name of job.modules) {
    try {
      const found = Object.values(await import('/m/' + name));
      mermaid = found.find(v => v && typeof v.render === 'function' && typeof v.initialize === 'function');
    } catch (e) {}
    if (mermaid) break;
  }
  if (!mermaid) throw new Error('no Mermaid among the modules');
  mermaid.initialize({ startOnLoad: false, fontSize: 14, theme: 'base', themeVariables: job.variables, securityLevel: 'loose',
    htmlLabels: false, flowchart: { htmlLabels: false, useMaxWidth: false, curve: 'basis', nodeSpacing: 28, rankSpacing: 44, padding: 10, wrappingWidth: 260 },
    sequence: { useMaxWidth: false, mirrorActors: false, actorFontFamily: job.variables.fontFamily, noteFontFamily: job.variables.fontFamily,
      messageFontFamily: job.variables.fontFamily } });
  await document.fonts.ready;
  const out = {};
  for (const [key, source] of Object.entries(job.diagrams)) {
    try { out[key] = (await mermaid.render('d' + key, source)).svg; } catch (e) { out[key] = { error: String(e) }; }
  }
  await done(out);
} catch (e) { await done({ error: String(e) }); }
</script></body>"""


def blocks():
    for folder in ("wiki", "wiki-embedded"):
        for page in sorted((ROOT / folder).rglob("*.md")):
            for match in MERMAID.finditer(page.read_text(encoding="utf-8")):
                yield "%s/%s" % (folder, page.relative_to(ROOT / folder).as_posix()), match.group(2)


def plain(source: str) -> str:
    """Without the page's own fills: the drawing takes the site's colors. A
    backslash, which the pages write twice, goes in by its number. Mermaid
    takes one before an N for a new line, so that N is the Greek letter of the
    same shape until the drawing is done."""
    lines = [l for l in source.split("\n") if not re.match(r"\s*(?:style|classDef|class|linkStyle)\s", l)]
    text = re.sub(r"\\{1,2}", "#92;", "\n".join(lines))
    return text.replace("#92;N", "#92;\u039d").replace("#92;n", "#92;\u0578")


# The room a page has for a drawing whose letters keep their size.
ROOM = 745
ACROSS = re.compile(r"^(\s*(?:graph|flowchart)\s+)(LR|RL|TB|TD|BT)\b", re.M)


def narrower(source: str) -> list[str]:
    """The same diagram in forms that take less room, the nearest one first."""
    if source.lstrip().startswith("sequenceDiagram"):
        return ['%%{init: {"sequence": {"wrap": true, "width": 130, "actorMargin": ' + gap + '}}}%%\n' + source for gap in ("110", "70")]
    if not ACROSS.search(source):
        return []
    other = ACROSS.sub(lambda m: m.group(1) + ("TB" if m.group(2) in ("LR", "RL") else "LR"), source, count=1)
    close = '%%{init: {"flowchart": {"wrappingWidth": 215, "nodeSpacing": 14, "rankSpacing": 36, "padding": 8}}}%%\n'
    return [close + source, '%%{init: {"flowchart": {"wrappingWidth": 215}}}%%\n' + other, close + other]


def width(svg) -> float:
    box = re.search(r'viewBox="[\d.\-]+ [\d.\-]+ ([\d.\-]+)', svg) if isinstance(svg, str) else None
    return float(box.group(1)) if box else float("inf")


def draw(diagrams: dict[str, str], modules: pathlib.Path) -> dict:
    names = sorted((p.name for p in modules.glob("*.js")), key=lambda n: (not n.startswith(("mermaid", "chunk-")), n))
    job = json.dumps({"modules": names, "variables": VARIABLES, "diagrams": diagrams}).encode("utf-8")
    result, got = {}, threading.Event()

    class Handler(http.server.BaseHTTPRequestHandler):
        def answer(self, body: bytes, kind: str):
            self.send_response(200)
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            if self.path == "/":
                self.answer(PAGE.encode("utf-8"), "text/html; charset=utf-8")
            elif self.path == "/job":
                self.answer(job, "application/json")
            elif self.path.startswith("/m/") and (modules / pathlib.PurePosixPath(self.path).name).is_file():
                self.answer((modules / pathlib.PurePosixPath(self.path).name).read_bytes(), "text/javascript")
            else:
                self.send_error(404)

        def do_POST(self):
            result.update(json.loads(self.rfile.read(int(self.headers["Content-Length"]))))
            self.answer(b"", "text/plain")
            got.set()

        def log_message(self, *args):
            pass

    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    profile = tempfile.mkdtemp(prefix="padforge-diagrams-")
    edge = next((e for e in EDGE if pathlib.Path(e).is_file()), None) or shutil.which("msedge")
    browser = subprocess.Popen([edge, "--headless=new", "--disable-gpu", "--no-first-run", "--user-data-dir=" + profile,
                                "http://127.0.0.1:%d/" % server.server_address[1]],
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        if not got.wait(120):
            raise SystemExit("Edge gave no drawings within two minutes")
    finally:
        browser.kill()
        browser.wait()
        server.shutdown()
        shutil.rmtree(profile, ignore_errors=True)
    return result


def tokens(svg: str, key: str) -> str:
    """The drawing in the site's own colors, its size stated, nothing else in it."""
    def swap(match):
        return TOKENS.get(match.group(0).lower(), match.group(0))
    svg = re.sub(r"#[0-9a-fA-F]{6}\b", swap, svg)
    for color, token in TOKENS.items():
        r, g, b = (int(color[i:i + 2], 16) for i in (1, 3, 5))
        svg = re.sub(r"rgb\(\s*%d\s*,\s*%d\s*,\s*%d\s*\)" % (r, g, b), token, svg)
    svg = re.sub(r"@keyframes [^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}", "", svg)
    svg = svg.replace("\u039d", "N").replace("\u0578", "n")
    # No shadows: a box is told from its ground by its edge.
    svg = re.sub(r"<defs><filter.*?</filter></defs>", "", svg, flags=re.S)
    svg = re.sub(r"<filter.*?</filter>", "", svg, flags=re.S)
    svg = re.sub(r"filter:[^;}]*;?", "", svg)
    # A group's name stands in its corner, where no line runs through it.
    svg = re.sub(r'(<rect [^>]*?x="([\d.\-]+)" y="([\d.\-]+)"[^>]*></rect><g class="cluster-label\s*" transform=")translate\([^)]*\)',
                 lambda m: "%stranslate(%.1f, %.1f)" % (m.group(1), float(m.group(2)) + 14, float(m.group(3)) + 8), svg)
    # The words on a line hide the line behind them, and a box has the corner of
    # the site's small cards.
    svg = svg.replace(".edgeLabel rect{opacity:0.5;", ".edgeLabel rect{")
    svg = re.sub(r"(#d\w+) \.node rect,", r"\1 .node rect.basic,\1 rect.actor{rx:8px;ry:8px;}\1 .cluster rect{rx:10px;ry:10px;}\1 .node rect,", svg, count=1)
    box = re.search(r'viewBox="([\d.\-]+) ([\d.\-]+) ([\d.\-]+) ([\d.\-]+)"', svg)
    width, height = (round(float(n)) for n in box.group(3, 4))
    svg = re.sub(r'(<svg[^>]*?)\s(?:width|height)="[^"]*"', r"\1", svg)
    svg = re.sub(r'(<svg[^>]*?)\s(?:width|height)="[^"]*"', r"\1", svg)
    svg = re.sub(r'(<svg[^>]*?)\s(?:style|role|aria-roledescription)="[^"]*"', r"\1", svg)
    svg = re.sub(r'(<svg[^>]*?)\s(?:style|role|aria-roledescription)="[^"]*"', r"\1", svg)
    svg = re.sub(r'(<svg[^>]*?)\s(?:style|role|aria-roledescription)="[^"]*"', r"\1", svg)
    return svg.replace("<svg", '<svg width="%d" height="%d" role="img"' % (width, height), 1).replace("\n", " ").strip() + "\n"


def draw_missing(everything: bool = False, modules: pathlib.Path | None = None) -> int:
    """Draw what has no drawing yet, and tell how many did not come out."""
    DIAGRAMS.mkdir(parents=True, exist_ok=True)
    wanted = {diagram_key(source): (page, source) for page, source in blocks() if not diagram_map(source)}
    todo = {key: plain(source) for key, (page, source) in wanted.items()
            if everything or not (DIAGRAMS / (key + ".svg")).is_file()}
    failed = 0
    if todo:
        modules = modules or next(iter(sorted(glob.glob(CODE), reverse=True)), None)
        if modules is None:
            raise SystemExit("Name the folder with Mermaid's ES modules: tools/render_diagrams.py --mermaid <folder>")
        drawn = draw(todo, pathlib.Path(modules))
        if isinstance(drawn.get("error"), str):
            raise SystemExit(drawn["error"])
        wide = [key for key, svg in drawn.items() if isinstance(svg, str) and width(svg) > ROOM]
        forms = {"%s_%d" % (key, n): form for key in wide for n, form in enumerate(narrower(todo[key]))}
        if forms:
            others = draw(forms, pathlib.Path(modules))
            for key in wide:
                tried = [drawn[key]] + [others["%s_%d" % (key, n)] for n in range(len(narrower(todo[key])))]
                tried = [svg for svg in tried if isinstance(svg, str)]
                drawn[key] = next((svg for svg in tried if width(svg) <= ROOM), min(tried, key=width))
        for key, svg in drawn.items():
            if isinstance(svg, dict):
                failed += 1
                print("%s: %s" % (wanted[key][0], svg["error"]))
                continue
            (DIAGRAMS / (key + ".svg")).write_text(tokens(svg, key), encoding="utf-8", newline="\n")
            print("%s: %s.svg" % (wanted[key][0], key))
    for old in DIAGRAMS.glob("*.svg"):
        if old.stem not in wanted:
            old.unlink()
            print("removed", old.name)
    print("%d diagrams, %d drawn now" % (len(wanted), len(todo) - failed))
    return failed


def main() -> int:
    parser = argparse.ArgumentParser(description="Draw the diagrams of the documentation.")
    parser.add_argument("--mermaid", type=pathlib.Path, help="the folder with Mermaid's ES modules")
    parser.add_argument("--all", action="store_true", help="draw every diagram again")
    options = parser.parse_args()
    return 1 if draw_missing(options.all, options.mermaid) else 0


if __name__ == "__main__":
    sys.exit(main())
