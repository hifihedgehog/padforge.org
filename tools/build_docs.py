"""Build the two documentation sites.

    python -I -X utf8 tools/build_docs.py                 into docs/
    python -I -X utf8 tools/build_docs.py --out <folder>  into <folder>/docs, to look at

PadForge for Windows comes from wiki/ and goes to docs/. PadForge Embedded
comes from wiki-embedded/ and goes to docs/embedded/, inside the first one,
so a plain "mkdocs build" would delete it. This script builds both beside
the target, checks them together and changes the target only when nothing is
wrong. Files that did not change are left alone. A diagram without a drawing
is drawn first (tools/render_diagrams.py).

A build fails on any warning of MkDocs, on a link or an anchor that leads
nowhere (within a site, between the two, or into the rest of padforge.org),
on a tag no browser knows, on Markdown left in the text, on a picture without
an alt text, on a card without a link, on a file loaded from another server,
on a straight quote and on an invisible character.

    --take <dir>       first bring PadForge Embedded's pages and pictures from
                       this folder into wiki-embedded/. The index pages stay
                       the ones there, they hold the cards. May be repeated
    --draft            to look at pages in work: a page or a picture that is
                       not there yet gets a placeholder, a warning is told
                       and does not stop the build
    --marks            list the marks the writers left in the pages, such as
                       <!-- SCREENSHOT: ... -->, which never reach the site
    --serve [port]     show the result on http://localhost:<port>/docs/
"""

from __future__ import annotations

import argparse
import collections
import filecmp
import gzip
import http.server
import os
import pathlib
import re
import shutil
import subprocess
import sys
import time
import urllib.parse

import lxml.html

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import render_diagrams  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
STAGE = pathlib.Path(os.environ.get("LOCALAPPDATA") or pathlib.Path.home()) / "padforge-docs-cache" / ("stage-%d" % os.getpid())
ORIGINS = ("https://padforge.org", "http://padforge.org")

HTML_TAGS = set("""a abbr address article aside audio b bdi bdo blockquote body br button canvas caption cite code col
colgroup data dd del details dfn dialog div dl dt em fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 head
header hgroup hr html i iframe img input ins kbd label legend li link main map mark menu meta meter nav noscript object
ol optgroup option output p picture pre progress q rp rt ruby s samp script search section select slot small source
span strong style sub summary sup table tbody td template textarea tfoot th thead time title tr track u ul var video
wbr""".split())
SVG_TAGS = set("""svg g path rect circle ellipse line polyline polygon text tspan defs marker use symbol title desc
clippath lineargradient radialgradient stop mask pattern style""".split())
INVISIBLE = re.compile("[\u00ad\u061c\u115f\u1160\u180e\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\u3164\ufe00-\ufe0f\ufeff\ufff9-\ufffb]")
LEFTOVER = re.compile(r"^(?:!!!|\?\?\?\+?|===) |```|\]\(\S+\)|\{ ?[:.#][\w-]+|\{ crop=")
VERBATIM = " or ".join("ancestor::" + name for name in ("code", "pre", "kbd", "samp", "script", "style", "svg", "math"))
MARK = re.compile(r"<!--\s*(.*?)\s*-->", re.S)

# What a folder of pages may hold beside the pages.
MEDIA = {".webp", ".png", ".jpg", ".svg", ".mp4", ".webm", ".vtt"}

# What MkDocs says when all is well.
NEWS = re.compile(r"INFO +-  (?:Cleaning site directory|Building documentation to directory|Documentation built in|Pictures: )")


def take(source: pathlib.Path) -> None:
    """Bring PadForge Embedded's pages and pictures over from their own folder."""
    if not (source / "reference").is_dir():
        raise SystemExit("%s holds no pages of PadForge Embedded" % source)
    taken = same = 0
    for file in sorted(source.rglob("*")):
        page = file.suffix == ".md" and file.name != "index.md" and not file.name.endswith(".seed.md")
        if not file.is_file() or not (page or file.suffix in MEDIA):
            continue
        place = ROOT / "wiki-embedded" / file.relative_to(source)
        data = file.read_bytes()
        if place.is_file() and place.read_bytes().replace(b"\r\n", b"\n") == data.replace(b"\r\n", b"\n"):
            same += 1
            continue
        place.parent.mkdir(parents=True, exist_ok=True)
        place.write_bytes(data)
        taken += 1
    print("%s: %d files taken, %d as they were" % (source, taken, same))


def run_mkdocs(config: str, target: pathlib.Path, options) -> subprocess.Popen:
    env = dict(os.environ, NO_MKDOCS_2_WARNING="1", PADFORGE_DOCS_BUILD="1", PYTHONUTF8="1", PYTHONDONTWRITEBYTECODE="1")
    command = [sys.executable, "-X", "utf8", "-m", "mkdocs", "build", "-f", str(ROOT / config), "-d", str(target)]
    if options.draft:
        env["PADFORGE_DOCS_DRAFT"] = "1"
    else:
        command.append("--strict")
    return subprocess.Popen(command, cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                            text=True, encoding="utf-8")


def build(options) -> pathlib.Path | None:
    shutil.rmtree(STAGE, ignore_errors=True)
    started = time.monotonic()
    jobs = {name: run_mkdocs(config, STAGE / name, options)
            for name, config in (("windows", "mkdocs.yml"), ("embedded", "mkdocs-embedded.yml"))}
    failed = False
    for name, job in jobs.items():
        said, _ = job.communicate()
        lines = [line for line in said.splitlines() if line.strip()]
        told = [line for line in lines if not NEWS.match(line)]
        if options.draft and not job.returncode:
            print("%s: MkDocs has %d things to say%s" % (name, len(told), "".join("\n  " + line for line in told[:6])))
        elif job.returncode or told:
            failed = True
            print("--- %s ---\n%s" % (name, "\n".join(told or lines)))
    if failed:
        return None
    os.replace(STAGE / "embedded", STAGE / "windows" / "embedded")
    name_all_pages(STAGE / "windows")
    print("Built in %.0f s" % (time.monotonic() - started))
    return STAGE / "windows"


def name_all_pages(docs: pathlib.Path) -> None:
    """Search engines know docs/sitemap.xml, so it names the pages of both sites."""
    own, other = docs / "sitemap.xml", (docs / "embedded" / "sitemap.xml").read_text(encoding="utf-8")
    text = own.read_text(encoding="utf-8").replace("</urlset>", "    " + other[other.index("<url>"):])
    own.write_text(text, encoding="utf-8", newline="\n")
    (docs / "sitemap.xml.gz").write_bytes(gzip.compress(text.encode("utf-8"), mtime=0))


# ---- Checks ----------------------------------------------------------------

class Tree:
    """The site as it will stand: the new docs over the rest of padforge.org."""

    def __init__(self, docs: pathlib.Path):
        self.docs = docs
        self.anchors: dict[pathlib.Path, set[str]] = {}

    def file(self, path: str) -> pathlib.Path | None:
        path = urllib.parse.unquote(path)
        if path == "/docs" or path.startswith("/docs/"):
            place = self.docs / path[len("/docs"):].lstrip("/")
        else:
            place = ROOT / path.lstrip("/")
        if place.is_dir():
            place = place / "index.html"
        return place if place.is_file() else None

    def ids(self, file: pathlib.Path) -> set[str]:
        if file not in self.anchors:
            page = lxml.html.parse(str(file), lxml.html.HTMLParser(encoding="utf-8")).getroot()
            self.anchors[file] = set(page.xpath("//@id")) | set(page.xpath("//a/@name"))
        return self.anchors[file]


def check(docs: pathlib.Path) -> list[tuple[str, str]]:
    """What is wrong, as pairs of the page and the finding."""
    tree, wrong = Tree(docs), []
    parsed = {}
    for file in sorted(docs.rglob("*.html")):
        root = lxml.html.parse(str(file), lxml.html.HTMLParser(encoding="utf-8", huge_tree=True)).getroot()
        parsed[file] = root
        tree.anchors[file] = set(root.xpath("//@id")) | set(root.xpath("//a/@name"))
    links = 0
    for file, root in parsed.items():
        name = file.relative_to(docs).as_posix()
        here = "/docs/" + (name[: -len("index.html")] if name.endswith("index.html") else name)

        def found(what: str) -> None:
            wrong.append((here, what))

        wanted = [("href", v) for v in root.xpath("//a/@href | //link/@href")]
        wanted += [("src", v) for v in root.xpath("//*[self::img or self::script or self::video or self::source or self::iframe]/@src | //video/@poster")]
        for group in root.xpath("//@srcset"):
            wanted += [("src", part.split()[0]) for part in group.split(",") if part.strip()]
        for kind, value in dict.fromkeys(wanted):
            address = value.strip()
            for origin in ORIGINS:
                if address.startswith(origin):
                    address = address[len(origin):] or "/"
            parts = urllib.parse.urlsplit(address)
            if parts.scheme or parts.netloc:
                if kind == "src" and parts.scheme != "data":
                    found("%s comes from another server" % value)
                continue
            links += 1
            target = file if not parts.path else tree.file(urllib.parse.urljoin(here, parts.path))
            if target is None:
                found("%s leads nowhere" % value)
            elif parts.fragment and target.suffix == ".html":
                anchor = urllib.parse.unquote(parts.fragment)
                if anchor not in tree.ids(target) and not anchor.startswith("__"):
                    found("%s has no such anchor" % value)
        for tag in {e.tag for e in root.find("body").iter() if isinstance(e.tag, str)} - HTML_TAGS - SVG_TAGS:
            found("<%s> is no tag a browser knows" % tag)
        for image in root.xpath("//article//img[not(@alt)]"):
            found("%s has no alt text" % image.get("src"))
        for card in root.xpath("//div[contains(concat(' ', @class, ' '), ' pf-cards ')]/*/li"):
            if not card.xpath(".//strong/a[normalize-space()]"):
                found("a card has no link: %s" % " ".join(card.text_content().split())[:80])
        for text in root.xpath("//article//text()[not(ancestor::code or ancestor::pre or ancestor::script or ancestor::style)]"):
            if LEFTOVER.search(text.strip()):
                found("Markdown is left in the text: %s" % text.strip()[:80])
        for text in root.xpath("//body//text()[not(%s)]" % VERBATIM):
            if "'" in text or '"' in text:
                found("a straight quote: %s" % " ".join(text.split())[:80])
        invisible = INVISIBLE.search(root.text_content())
        if invisible:
            found("an invisible character, U+%04X" % ord(invisible.group()))
    print("Checked %d pages and %d links" % (len(parsed), links))
    return wrong


def tell(wrong: list[tuple[str, str]], most: int = 60) -> None:
    """One line for a finding, however many pages have it."""
    pages = collections.defaultdict(list)
    for page, what in wrong:
        pages[what].append(page)
    for what, where in list(pages.items())[:most]:
        print("  %s%s: %s" % (where[0], "" if len(where) == 1 else " and %d more" % (len(where) - 1), what))
    if len(pages) > most:
        print("  and %d other things" % (len(pages) - most))


def marks() -> None:
    """What the writers left to do, from the sources."""
    for folder in (ROOT / "wiki", ROOT / "wiki-embedded"):
        for page in sorted(folder.rglob("*.md")):
            for mark in MARK.findall(page.read_text(encoding="utf-8")):
                print("  %s: %s" % (page.relative_to(folder.parent).as_posix(), " ".join(mark.split())))


# ---- The target ------------------------------------------------------------

def bring_over(source: pathlib.Path, target: pathlib.Path) -> None:
    """Make the target the same as the source, touching only what differs."""
    wrote = removed = 0
    new = {p.relative_to(source) for p in source.rglob("*") if p.is_file()}
    old = {p.relative_to(target) for p in target.rglob("*") if p.is_file()} if target.is_dir() else set()
    for name in sorted(new):
        place = target / name
        if name in old and filecmp.cmp(source / name, place, shallow=False):
            continue
        place.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source / name, place)
        wrote += 1
    for name in sorted(old - new):
        (target / name).unlink()
        removed += 1
    for folder in sorted((p for p in target.rglob("*") if p.is_dir()), reverse=True):
        if not any(folder.iterdir()):
            folder.rmdir()
    print("%s: %d files, %d written, %d removed" % (target, len(new), wrote, removed))


def serve(folder: pathlib.Path, port: int) -> None:
    class Handler(http.server.SimpleHTTPRequestHandler):
        def translate_path(self, path):
            clean = urllib.parse.unquote(urllib.parse.urlsplit(path).path).lstrip("/")
            return str((folder if clean.startswith("docs") else ROOT) / clean)

        def log_message(self, *args):
            pass

    print("http://localhost:%d/docs/ and http://localhost:%d/docs/embedded/, Ctrl+C ends it" % (port, port))
    http.server.ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()


def main() -> int:
    parser = argparse.ArgumentParser(description="Build the two documentation sites.")
    parser.add_argument("--out", type=pathlib.Path, help="a folder to build into, to look at the result")
    parser.add_argument("--draft", action="store_true", help="pages that are not written yet get a placeholder")
    parser.add_argument("--take", type=pathlib.Path, action="append", default=[], help="bring PadForge Embedded's pages from this folder first")
    parser.add_argument("--marks", action="store_true", help="list the marks the writers left in the pages")
    parser.add_argument("--serve", type=int, nargs="?", const=8060, help="show the result in a browser")
    options = parser.parse_args()
    if options.draft and not options.out:
        parser.error("--draft is for a look: give --out as well")
    out = (options.out.resolve() if options.out else ROOT)
    for folder in options.take:
        take(folder)
    render_diagrams.draw_missing()
    try:
        docs = build(options)
        if docs is None:
            print("Nothing was changed.")
            return 1
        wrong = check(docs)
        tell(wrong)
        if options.marks:
            marks()
        if wrong and not options.out:
            print("%d things to mend. docs/ was not changed." % len(wrong))
            return 1
        bring_over(docs, out / "docs")
        if wrong:
            print("%d things to mend." % len(wrong))
    finally:
        shutil.rmtree(STAGE, ignore_errors=True)
    if options.serve:
        try:
            serve(out, options.serve)
        except KeyboardInterrupt:
            pass
    return 1 if wrong else 0


if __name__ == "__main__":
    sys.exit(main())
