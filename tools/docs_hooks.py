"""What the two documentation sites do beyond their theme.

mkdocs-base.yml names this file as a hook of both sites: PadForge for
Windows, from wiki/ into docs/, and PadForge Embedded, from wiki-embedded/
into docs/embedded/. Pages stay plain Markdown. This is what happens to them
on the way:

  opening line   The italic line under the title becomes the page's lede and
                 its description.
  contents       The list of the page's sections stands beside it, or closed
                 under the opening line on a narrow window. A list of links
                 that a page keeps under "Contents" says the same and goes.
  quotes         Markdown's own smarty turns them. What it does not see
                 (HTML in a page, the captions) or gets wrong (after a slash,
                 beside a code span) is turned here.
  pictures       A picture alone in its paragraph becomes a figure with its
                 alt text as the caption, two small sizes beside the original,
                 its size stated, and a link that opens the original. None is
                 higher than the window or larger than the program shows it.
                 One that is much higher than wide has its caption beside it,
                 and two of those in a row stand side by side. The screen of
                 a phone is drawn as a phone.
  tables         Get a frame that scrolls and a class with their column count.
                 A phone shows one of three or more columns row by row, each
                 value beside the name of its column.
  long names     A long name in code, a heading or the rail may break at its
                 joints.
  callouts       A quote that starts with a bold "Tip:", "Note:",
                 "Important:" or "Warning:" becomes a callout.
  diagrams       A mermaid block shows its drawing from tools/diagrams. One with
                 many parts in several groups would be too wide to read. It
                 becomes a map: a band for each group, a card for each part.
  tabs           Each one carries its name, which stands above it on paper.
  trees          A tree or a file list written as text becomes a list that fits
                 any window, each note beside its name (docs_trees.py). Other
                 text drawings shrink to the room they have, then scroll.
  flows          A numbered list in <div class="pf-flow" markdown> is a flow: its
                 stages stand on one line that runs down.
  cards          A list in <div class="pf-cards" markdown> becomes cards. The
                 picture of a card is cut from the file it names. A picture
                 of padforge.org itself (/assets/...) brings the sizes that
                 its own build has made.
  last updated   The closing line moves to the foot of the article.
  links          A full address into either site becomes a relative one, so a
                 build in any folder holds together.
  comments       A writer's marks (<!-- ... -->) stay in the source.
  the switch     Each page knows its counterpart in the other product.
  search         The index is read when somebody searches, not on every page
                 (assets/javascripts/search.js).

The drawn sizes of the pictures are kept by content in
%LOCALAPPDATA%/padforge-docs-cache, outside the repository.
"""

from __future__ import annotations

import concurrent.futures
import hashlib
import io
import json
import logging
import os
import pathlib
import posixpath
import re
import threading
from html import escape, unescape

import docs_trees
import yaml
from bs4 import BeautifulSoup, Comment, NavigableString
from mkdocs.exceptions import PluginError
from mkdocs.plugins import CombinedEvent, event_priority
from mkdocs.structure.files import File, Files, InclusionLevel
from PIL import Image

log = logging.getLogger("mkdocs.hooks.padforge")

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIAGRAMS = ROOT / "tools" / "diagrams"
CACHE = pathlib.Path(os.environ.get("LOCALAPPDATA") or pathlib.Path.home()) / "padforge-docs-cache"
ORIGIN = "https://padforge.org"

# Where each site lives, seen from the address both share.
BASE = {"windows": "/docs/", "embedded": "/docs/embedded/"}
SOURCE = {"windows": "wiki", "embedded": "wiki-embedded"}
CONFIG = {"windows": "mkdocs.yml", "embedded": "mkdocs-embedded.yml"}

# Pages whose counterpart has another name, Windows first.
COUNTERPARTS = [
    ("features/dashboard.md", "features/home.md"),
    ("features/driver-management.md", "features/updates.md"),
    ("features/game-mods.md", "features/adaptive-triggers.md"),
    ("features/automation.md", "features/plugins.md"),
    ("features/scripts.md", "features/plugins.md"),
    ("features/assistants.md", "features/plugins.md"),
    ("features/screen-color.md", "features/lighting.md"),
    ("features/on-screen-keyboard.md", "features/the-display.md"),
    ("features/on-screen-keyboard.md", "guides/set-up-at-the-display.md"),
    ("features/remote-play.md", "guides/play-on-a-tv.md"),
    ("guides/remote-play.md", "guides/play-in-a-browser.md"),
    ("features/devices.md", "guides/bluetooth.md"),
    ("features/controller-slots.md", "guides/several-controllers.md"),
    ("features/screen-overlay.md", "features/overlays.md"),
    ("features/dashboard.md", "features/the-page.md"),
    ("features/settings.md", "features/network.md"),
    ("guides/switching.md", "guides/from-windows.md"),
    ("start/installation.md", "start/first-start.md"),
    ("reference/dsu-motion-server.md", "features/motion-server.md"),
    ("reference/dsu-protocol.md", "features/motion-server.md"),
    ("reference/input-pipeline.md", "reference/input-path.md"),
    ("reference/sdl3-integration.md", "reference/device-readers.md"),
    ("reference/hidmaestro-deep-dive.md", "reference/virtual-controllers-internals.md"),
    ("reference/hidmaestro-deep-dive.md", "reference/windows-layer.md"),
    ("reference/driver-installation-internals.md", "reference/installer-internals.md"),
    ("reference/remote-play-internals.md", "reference/remote-play-receiver.md"),
    ("reference/remote-play-internals.md", "reference/video-decoder-internals.md"),
    ("reference/remote-link-internals.md", "reference/network-services-internals.md"),
    ("reference/peripheral-outputs-internals.md", "reference/device-outputs-internals.md"),
    ("reference/settings-and-serialization.md", "reference/settings-and-files.md"),
    ("reference/controller-audio-internals.md", "reference/sound-internals.md"),
    ("reference/2d-overlay-system.md", "reference/display-internals.md"),
    ("reference/external-control-internals.md", "reference/page-server-internals.md"),
    ("reference/xaml-views.md", "reference/page-internals.md"),
    ("features/problem-recorder.md", "reference/logs-and-diagnostics.md"),
]

CALLOUTS = {
    "tip": "tip", "note": "note", "important": "warning", "warning": "warning",
    "careful": "warning", "info": "note", "known limit": "note", "example": "example",
}

# How much a match in a section counts.
BOOST = {"start": 2, "guides": 2, "features": 2, "devices": 1.5, "faq.md": 1.2, "reference": 0.5}

# A section with no more pages than this shows its groups open.
OPEN_GROUPS = 20

# The widths a figure is drawn at: the reading column, and twice that.
FIGURE_WIDTHS = (800, 1600)

# How high a picture stands on the page at most (extra.css, --tall), how wide
# one may be that has its caption beside it, and the proportions of a phone's
# screen, which no window or card has.
TALL = 720
BESIDE = 440
PHONE = (2.1, 2.3)
AVIF = {"format": "AVIF", "quality": 65, "subsampling": "4:4:4", "speed": 6, "max_threads": 1}

_state: dict = {}
_pool = concurrent.futures.ThreadPoolExecutor(max_workers=max(2, (os.cpu_count() or 4) - 2))
_lock = threading.Lock()


# ---- Configuration ---------------------------------------------------------

def _nav_pages(nav, section=None, out=None):
    out = [] if out is None else out
    for entry in nav:
        if isinstance(entry, str):
            out.append(entry)
        else:
            for value in entry.values():
                if isinstance(value, str):
                    out.append(value)
                else:
                    _nav_pages(value, section, out)
    return out


def _nav_titles(nav, name=None):
    for entry in nav:
        if isinstance(entry, str):
            yield name, entry
        else:
            for title, value in entry.items():
                if isinstance(value, str):
                    yield title, value
                else:
                    yield from _nav_titles(value, title)


def on_startup(command, dirty):
    _state["command"] = command


def on_config(config):
    product = config.extra.get("product")
    if product not in BASE:
        raise PluginError("extra.product must be 'windows' or 'embedded'")

    # A build empties its folder, and docs/ holds both sites.
    target = pathlib.Path(config.site_dir).resolve()
    if _state.get("command") == "build" and (target == ROOT / "docs" or ROOT / "docs" in target.parents):
        if os.environ.get("PADFORGE_DOCS_BUILD") != "1":
            raise PluginError("Build with tools/build_docs.py: docs/ holds both documentation sites, "
                              "and a build of one empties its folder. To look at one, build with -d <folder>.")

    other = "embedded" if product == "windows" else "windows"
    nav = yaml.safe_load((ROOT / CONFIG[other]).read_text(encoding="utf-8"))["nav"]
    _state.update(product=product, other=other, other_pages=set(_nav_pages(nav)), pictures={}, new_files={}, maps={}, drawn={}, searched={})

    # A changed style sheet or script gets a new address, so a reader never
    # sees a new page in an old style.
    sheet = ROOT / "wiki" / "stylesheets" / "extra.css"
    config.extra_css = ["stylesheets/extra.css?v=" + _digest(sheet.read_bytes())]
    for script in config.extra_javascript:
        path = ROOT / "wiki" / "overrides" / str(getattr(script, "path", script))
        if path.is_file() and hasattr(script, "path"):
            script.path = str(script.path).split("?")[0] + "?v=" + _digest(path.read_bytes())
    return config


def _digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()[:10]


def on_files(files, config):
    # The style sheet has one home, wiki/stylesheets. The other site takes it
    # from there.
    if _state["product"] == "embedded" and files.get_file_from_path("stylesheets/extra.css") is None:
        files.append(File.generated(config, "stylesheets/extra.css",
                                    abs_src_path=str(ROOT / "wiki" / "stylesheets" / "extra.css")))
    if os.environ.get("PADFORGE_DOCS_DRAFT") == "1":
        for title, src in _nav_titles(config.nav):
            if files.get_file_from_path(src) is None:
                files.append(File.generated(config, src, content="# %s\n\n*This page is not written yet.*\n" % title))
    return files


def on_nav(nav, config, files):
    # The groups of a short section stand open under a heading. In a long one
    # they open and close, with the reader's own group open.
    for section in nav.items:
        if section.children:
            pages = sum(len(child.children) if child.children else 1 for child in section.children)
            for child in section.children:
                child.pf_open = bool(child.children) and pages <= OPEN_GROUPS
    return nav


# ---- The switch between the products ---------------------------------------

def _counterpart(src: str) -> str:
    """The page of the other product that answers the same question."""
    pages = _state["other_pages"]
    if src in pages:
        return src
    for windows, embedded in COUNTERPARTS:
        here, there = (windows, embedded) if _state["product"] == "windows" else (embedded, windows)
        if src == here and there in pages:
            return there
    section = src.split("/")[0] + "/index.md" if "/" in src else "index.md"
    return section if section in pages else "index.md"


def _address(src: str) -> str:
    """index.md -> "", start/index.md -> "start/", a/b.md -> "a/b/"."""
    if src == "index.md":
        return ""
    if src.endswith("/index.md"):
        return src[: -len("index.md")]
    return src[: -len(".md")] + "/"


def _relative(target: str, page) -> str:
    """A path from the site root, seen from a page."""
    if page is None:
        return target
    here = BASE[_state["product"]] + page.url
    path, mark, anchor = target.partition("#")
    result = posixpath.relpath(path, here)
    if path.endswith("/") and not result.endswith("/"):
        result += "/"
    return result + mark + anchor


def switch_to(page) -> str:
    base = BASE[_state["other"]]
    if page is None:
        return base
    return _relative(base + _address(_counterpart(page.file.src_uri)), page)


def home_link(page) -> str:
    return _relative(BASE[_state["product"]], page)


def on_env(env, config, files):
    env.globals["switch_to"] = switch_to
    env.globals["site_link"] = _relative
    env.globals["home_link"] = home_link
    # Figures and cards name their files as the pages are read. By now all
    # pages have been, so what they need is drawn at once and joins the site.
    _draw_pictures(files, config)
    return env


# ---- Pages -----------------------------------------------------------------

MERMAID = re.compile(r"^([ \t]*)```mermaid[^\n]*\n(.*?)\n\1```[ \t]*$", re.S | re.M)


def diagram_key(source: str) -> str:
    lines = [line.rstrip() for line in source.replace("\r\n", "\n").strip("\n").split("\n")]
    indent = min((len(line) - len(line.lstrip()) for line in lines if line), default=0)
    return _digest("\n".join(line[indent:] for line in lines).encode("utf-8"))


def on_page_markdown(markdown, page, config, files):
    # A page for the reader stands above a page about the inside, and both
    # above a list of links, when a search finds them all.
    src = page.file.src_uri
    boost = 0.4 if src.endswith("index.md") else BOOST.get(src.split("/")[0], 1)
    page.meta["search"] = {"boost": boost, **(page.meta.get("search") or {})}

    # A front page has the whole width for its cards, and so has the first
    # page of a section, beside the section's own list. A page outside the
    # sections has no list, so its contents stand there (extra.css).
    if "hide" not in page.meta:
        if page.is_homepage:
            page.meta["hide"] = ["navigation", "toc", "footer"]
        elif src.endswith("index.md"):
            page.meta["hide"] = ["toc"]
        elif page.parent is None:
            page.meta["hide"] = ["navigation"]

    def drawing(match):
        key = diagram_key(match.group(2))
        if diagram_map(match.group(2)):
            _state["maps"][key] = match.group(2)
            return '%s<div class="pf-map" data-key="%s"></div>' % (match.group(1), key)
        if not (DIAGRAMS / (key + ".svg")).is_file():
            log.warning("%s: a diagram has no drawing (%s). Run: python tools/render_diagrams.py", page.file.src_uri, key)
            return match.group(0)
        _state["drawn"][key] = match.group(2)
        return '%s<div class="pf-diagram" data-key="%s"></div>' % (match.group(1), key)

    return MERMAID.sub(drawing, markdown)


def on_page_content(html, page, config, files):
    soup = BeautifulSoup(html, "html.parser")
    for comment in soup.find_all(string=lambda text: isinstance(text, Comment)):
        comment.extract()
    _lede(soup, page)
    _closing_line(soup, page)
    _own_contents(soup, page)
    _callouts(soup)
    _cards(soup, page, files)
    _figures(soup, page, files)
    _facts(soup)
    _diagrams(soup)
    _maps(soup)
    _text_diagrams(soup)
    _videos(soup)
    _links(soup, page)
    _quotes(soup)
    _contents(soup, page)
    _tables(soup)
    _tabs(soup)
    _long_names(soup)
    _long_labels(page)
    html = MARKED.sub("", soup.decode(formatter="minimal"))
    _state["searched"][page.file.src_uri] = _for_the_search(soup, page)

    def drawing(match):
        svg = (DIAGRAMS / (match.group(1) + ".svg")).read_text(encoding="utf-8").strip()
        return svg.replace('role="img"', 'role="img" aria-label="%s"' % escape(diagram_words(_state["drawn"][match.group(1)])), 1)
    return DRAWING.sub(drawing, html)


def _text(node) -> str:
    return re.sub(r"\s+", " ", node.get_text()).strip()


def _only_child(node, name):
    """The one element a paragraph holds, if it holds nothing else."""
    found = [c for c in node.children if not (isinstance(c, NavigableString) and not c.strip())]
    return found[0] if len(found) == 1 and getattr(found[0], "name", None) == name else None


def _lede(soup, page):
    title = soup.find("h1")
    lede = title.find_next_sibling() if title else None
    if lede is None or lede.name != "p":
        return
    emphasis = _only_child(lede, "em")
    if emphasis is not None:
        emphasis.unwrap()
        lede["class"] = ["pf-lede"]
    if (emphasis is not None or "pf-lede" in (lede.get("class") or [])) and not page.meta.get("description"):
        page.meta["description"] = escape(_text(lede), quote=True)


CLOSING = re.compile(r"^Last updated for (PadForge(?: Embedded)? [0-9]+(?:\.[0-9]+)*)\.?$")


def _closing_line(soup, page):
    for paragraph in reversed(soup.find_all("p", recursive=False)):
        match = CLOSING.match(_text(paragraph))
        if match is None:
            break
        rule = paragraph.find_previous_sibling()
        if rule is not None and rule.name == "hr":
            rule.decompose()
        paragraph.decompose()
        page.meta["pf_updated"] = match.group(1)
        break


OWN_CONTENTS = {"contents", "table of contents"}


def _own_contents(soup, page):
    """The page's own list of its sections goes: the rail holds the same one."""
    for heading in soup.find_all("h2"):
        name = "".join(str(c) for c in heading.children if isinstance(c, NavigableString)).strip().lower()
        if name not in OWN_CONTENTS:
            continue
        found, node = [], heading.find_next_sibling()
        while node is not None and node.name not in ("h1", "h2", "hr"):
            found.append(node)
            node = node.find_next_sibling()
        links = [a["href"] for part in found for a in part.find_all("a", href=True)]
        if not links or not all(href.startswith("#") for href in links):
            continue
        before = heading.find_previous_sibling()
        if before is not None and before.name == "hr" and node is not None and node.name == "hr":
            before.decompose()
        for part in found:
            part.decompose()
        for level in (page.toc.items, *(item.children for item in page.toc.items)):
            level[:] = [item for item in level if item.id != heading.get("id")]
        heading.decompose()


def _contents(soup, page):
    """For a window without room for the rail: the page's sections, closed."""
    items = list(page.toc)
    if items and items[0].level == 1:
        items = items[0].children
    if len(items) < 3 or "toc" in (page.meta.get("hide") or []):
        return
    bar = soup.new_tag("details", attrs={"class": "pf-contents", "data-search-exclude": ""})
    summary = soup.new_tag("summary")
    summary.string = "On this page"
    bar.append(summary)
    rows = soup.new_tag("ul")
    for item in items:
        link = soup.new_tag("a", href=item.url)
        link.string = unescape(item.title)
        row = soup.new_tag("li")
        row.append(link)
        rows.append(row)
    bar.append(rows)
    (soup.select_one("p.pf-lede") or soup.find("h1")).insert_after(bar)


# ---- Quotes ----------------------------------------------------------------

VERBATIM = ("code", "pre", "kbd", "samp", "script", "style", "svg", "math")
BLOCKS = ("p", "li", "td", "th", "h1", "h2", "h3", "h4", "h5", "h6", "figcaption", "summary", "dt", "dd", "label",
          "caption", "blockquote", "div", "ul", "ol", "table", "tr", "figure", "details", "section", "article", "video")
LSQ, RSQ, LDQ, RDQ = "\u2018", "\u2019", "\u201c", "\u201d"
MARKS = re.compile("[\"'\u2018\u2019\u201c\u201d]")


def _turn(text: str) -> str:
    """Every quote mark in a run of text, facing the word it belongs to."""
    out, double, single = list(text), 0, False
    for at, mark in enumerate(out):
        if mark not in "\"'" + LSQ + RSQ + LDQ + RDQ:
            continue
        before = out[at - 1] if at else " "
        after = text[at + 1] if at + 1 < len(text) else " "
        opens = before.isspace() or before in "([{\u2013\u2014" + LSQ + LDQ
        closes = after.isspace() or after in ".,;:!?)]}" + RSQ + RDQ
        if mark in "\"" + LDQ + RDQ:
            # Where the place leaves it open, an open quotation closes.
            left = opens if opens != closes else double == 0
            out[at] = LDQ if left else RDQ
            double = double + 1 if left else max(0, double - 1)
        elif opens != closes:
            # Before a word it opens, if another one closes later. If none
            # does, letters were left out.
            if closes or mark == RSQ:
                left = False
            else:
                left = mark == LSQ or bool(re.search("[^\\s([{]['\u2019](?!\\w)", text[at + 1:]))
            out[at], single = (LSQ, True) if left else (RSQ, False)
        elif opens:
            out[at], single = (RSQ, False) if single else (LSQ, True)
        else:
            out[at] = RSQ
    return "".join(out)


def _quotes(soup):
    """The page's text block by block, a code span standing for a word."""
    runs: dict[int, list] = {}
    for node in soup.find_all(string=True):
        if type(node) is not NavigableString or any(p.name in VERBATIM for p in node.parents):
            continue
        block = next((p for p in node.parents if p.name in BLOCKS), soup)
        runs.setdefault(id(block), []).append(node)
    for nodes in runs.values():
        if not any(MARKS.search(node) for node in nodes):
            continue
        text, spans, last = "", [], None
        for node in nodes:
            if last is not None and _word_between(last, node):
                text += "x"
            spans.append((node, len(text), len(text) + len(node)))
            text += node
            last = node
        # A quote at an edge of the run may stand beside a code span.
        head, tail = _word_beside(nodes[0], "previous_sibling"), _word_beside(nodes[-1], "next_sibling")
        turned = _turn(("x" if head else "") + text + ("x" if tail else ""))[1 if head else 0:]
        for node, start, end in spans:
            if turned[start:end] != text[start:end]:
                node.replace_with(NavigableString(turned[start:end]))


def _word_between(first, second) -> bool:
    """Whether a code span, a key or a picture stands between two texts."""
    for element in first.next_elements:
        if element is second:
            return False
        if getattr(element, "name", None) in (*VERBATIM, "img"):
            return True
    return False


def _word_beside(node, way) -> bool:
    beside = getattr(node, way)
    return getattr(beside, "name", None) in (*VERBATIM, "img")


def _callouts(soup):
    for quote in soup.find_all("blockquote"):
        first = quote.find("p")
        strong = first.find("strong") if first else None
        if strong is None or first.contents.index(strong) != 0:
            continue
        label = _text(strong).rstrip(":").lower()
        kind = CALLOUTS.get(label)
        if kind is None:
            continue
        title = soup.new_tag("p", attrs={"class": "admonition-title"})
        title.string = _text(strong).rstrip(":")
        strong.decompose()
        if first.contents and isinstance(first.contents[0], NavigableString):
            rest = first.contents[0].lstrip(": \n")
            first.contents[0].replace_with(rest[:1].upper() + rest[1:])
        quote.name = "div"
        quote["class"] = ["admonition", kind]
        quote.insert(0, title)


# The names of rows no longer than this stay on one line.
SHORT_NAME = 22
# On a phone a value longer than this stands under its column's name, a shorter
# one beside it. A description that is the row's only long value needs no name.
LONG_VALUE = 56
PLAIN = {"description", "what it does", "what it means", "meaning"}


# Lines such as "**File:** `x`" that follow one another say where a part stands
# and what it is. One alone is one of these, or a line of text. A search reads
# the files, not the namespace that half the reference shares.
FACTS_ALONE, FACTS_UNREAD = {"File", "Files", "Namespace"}, {"Namespace", "Visibility"}


def _facts(soup):
    for paragraph in soup.find_all("p", class_=False):
        if getattr(next(paragraph.children, None), "name", None) != "strong":
            continue
        lines = [[]]
        for child in paragraph.children:
            if isinstance(child, NavigableString):
                first, *rest = str(child).split("\n")
                lines[-1].append(NavigableString(first))
                lines += [[NavigableString(text)] for text in rest]
            elif child.name != "br":
                lines[-1].append(child)
        rows, named = [], 0
        for line in lines:
            line = [part for part in line if str(part)]
            strong = bool(line) and getattr(line[0], "name", None) == "strong"
            name = _text(line[0]) if strong else ""
            if strong and not name.endswith(":") and len(line) > 1 and str(line[1]).startswith(":"):
                line[1] = NavigableString(line[1][1:])
                name += ":"
            if name.endswith(":"):
                rows.append((name[:-1], line[1:]))
                named += 1
            elif strong:
                rows.append((None, line))
            elif rows and line:
                rows[-1][1].extend([NavigableString(" "), *line])
        if named < 2 and not (named == len(lines) == 1 and rows[0][0] in FACTS_ALONE):
            continue
        if not all("".join(part if isinstance(part, str) else part.get_text() for part in value).strip() for _, value in rows):
            continue
        facts, inner = soup.new_tag("div", attrs={"class": "pf-facts"}), None
        for name, value in rows:
            if name is None:
                place, inner = soup.new_tag("p"), None
                facts.append(place)
            else:
                if inner is None:
                    inner = soup.new_tag("dl")
                    facts.append(inner)
                row, term, place = soup.new_tag("div"), soup.new_tag("dt"), soup.new_tag("dd")
                term.string = name
                term["data-search-exclude"] = "true"
                if name in FACTS_UNREAD:
                    place["data-search-exclude"] = "true"
                row.extend([term, place])
                inner.append(row)
            if isinstance(value[0], NavigableString):
                value[0] = NavigableString(value[0].lstrip())
            place.extend(value)
        paragraph.replace_with(facts)


def _tables(soup):
    for table in soup.find_all("table"):
        if table.get("class"):
            continue
        rows = [row.find_all(["th", "td"], recursive=False) for row in table.find_all("tr")]
        columns = len(rows[0]) if rows else 0
        table["class"] = ["pf-table", "pf-table--%s" % (columns if columns < 6 else "many")]
        body = [[_text(cell) for cell in row] for row in rows if row and row[0].name == "td"]
        if body and max(len(row[0]) for row in body) <= SHORT_NAME:
            table["class"].append("pf-table--short")
        if columns > 2 and body and all(len(row) == columns for row in rows):
            heads = [_text(cell) for cell in rows[0]]
            long = [at for at in range(1, columns) if heads[at].lower() in PLAIN or max(len(row[at]) for row in body) > LONG_VALUE]
            named = [at for at in range(1, columns) if heads[at] and not (long == [at] and heads[at].lower() in PLAIN)]
            table["class"].append("pf-table--rows")
            table["style"] = ";".join('--c%d:"%s"' % (at + 1, heads[at].replace("\\", "\\\\").replace('"', '\\"')) for at in named)
            table["data-long"] = " ".join(str(at + 1) for at in long)
        table.wrap(soup.new_tag("div", attrs={"class": "pf-table-frame"}))


def _tabs(soup):
    for tabs in soup.select(".tabbed-set"):
        for label, block in zip(tabs.select(".tabbed-labels > label"), tabs.select(".tabbed-content > .tabbed-block")):
            block["data-tab"] = _text(label)


# From this length on a name in code may break, behind a point, a slash or a
# line, and between its words where a part is still that long. The columns of a
# table are narrower than a line of text. A mark at the start of a word, and a
# short ending such as .cs, stay where they are.
LONG_CODE, LONG_IN_TABLE = 24, 17
JOINTS = re.compile(r"(?<=[^\s(\[][/\\._:(])(?=[^/\\._:()])(?!\w{1,4}\W*$)|(?<=\w)(?=<\w)")
HUMPS = re.compile(r"(?<=[a-z0-9])(?=[A-Z])|(?<=\w[A-Z])(?=[A-Z][a-z])")


def _parts(name, longest=LONG_CODE):
    """A long name in the pieces it may break into."""
    parts = []
    for part in JOINTS.split(name):
        parts += HUMPS.split(part) if len(part) >= longest else [part]
    return parts


def _pieces(text, longest=LONG_CODE):
    """The same for a text of several words."""
    parts = [""]
    for word in re.split(r"(?<=\s)", text):
        first, *rest = _parts(word, longest) if len(word) >= LONG_IN_TABLE else [word]
        parts[-1] += first
        parts += rest
    return parts


def _jointed(soup, element, parts):
    """The element's text, with a joint between its pieces."""
    element.clear()
    for at, part in enumerate(parts):
        if at:
            element.append(soup.new_tag("wbr"))
        element.append(NavigableString(part))


HEADINGS = ("h1", "h2", "h3", "h4", "h5", "h6")


def _long_names(soup):
    """Where a long name may break. On a wide page only the longest names of a
    table do (extra.css)."""
    for code in soup.find_all("code"):
        table = code.find_parent("table")
        length = max(map(len, (code.string or "").split()), default=0)
        longest = LONG_IN_TABLE if table else LONG_CODE
        if length < longest or code.find_parent(["pre", *HEADINGS]):
            continue
        _jointed(soup, code, _pieces(code.string, longest))
        many = table is not None and {"pf-table--5", "pf-table--many"} & set(table.get("class") or [])
        if table and length > (LONG_IN_TABLE if many else LONG_CODE):
            code["class"] = [*(code.get("class") or []), "pf-long"]
    for heading in soup.find_all(HEADINGS):
        for text in heading.find_all(string=True):
            parts = _pieces(text)
            if len(parts) > 1 and max(map(len, text.split())) >= LONG_CODE:
                for at, part in enumerate(parts):
                    text.insert_before(*([soup.new_tag("wbr")] if at else []), NavigableString(part))
                text.extract()


def _long_labels(page):
    """The same joints for the names in the rail beside the page."""
    items = list(page.toc)
    while items:
        item = items.pop()
        items += item.children
        item.title = re.sub(r"[^\s<>&;]{%d,}" % LONG_CODE, lambda m: "<wbr>".join(_parts(m.group(0))), item.title)


# ---- Search ----------------------------------------------------------------

THEME_WORKER = re.compile(r'("search": "[^"]*assets/javascripts/)(workers/search\.[0-9a-f]+\.min\.js)"')


# What the reader sees and the search passes over has this mark.
MARKED = re.compile(' data-search-exclude="[^"]*"')


def _for_the_search(soup, page):
    """The page as the search reads it. Not in it: what is marked, the words
    under a picture, which would be the first line of a result, and three
    quarters of the Windows site's text, its reference. Of the reference's
    tables the search reads the names, of its code nothing: the pages say in
    words what both hold. A row of a table is a point of a list here, so that a
    result shows the row with the word and not the first ones."""
    parts = ["[data-search-exclude]", "figcaption", "thead"]
    if _state["product"] == "windows" and page.file.src_uri.startswith("reference/"):
        parts += ["td:not(:first-child)", "div.highlight", ".pf-tree__row > span"]
    for part in soup.select(", ".join(parts)):
        if not part.decomposed:
            part.decompose()
    for table in soup.find_all("table"):
        rows = soup.new_tag("ul")
        for row in table.find_all("tr"):
            point = soup.new_tag("li")
            for cell in row.find_all(["td", "th"], recursive=False):
                if not _text(cell):
                    continue
                for block in cell.find_all(["p", "ul", "ol", "li"]):
                    block.insert_after(" ")
                    block.unwrap()
                if point.contents:
                    point.append(" \u00b7 ")
                for part in list(cell.contents):
                    point.append(part.extract())
            if point.contents:
                rows.append(point)
        table.replace_with(rows)
    for facts in soup.select(".pf-facts > dl"):
        for value in facts.find_all("dd"):
            value.unwrap()
        for row in facts.find_all("div", recursive=False):
            row.name = "li"
        facts.name = "ul"
    return soup.decode(formatter="minimal")


# The theme's search reads a page here. It gets the one above, and the reader's
# page comes back behind it.
@event_priority(100)
def _page_for_the_search(context, page, config, nav):
    _state["page"], page.content = page.content, _state["searched"].pop(page.file.src_uri, page.content)


@event_priority(-100)
def _page_for_the_reader(context, page, config, nav):
    page.content = _state.pop("page")


on_page_context = CombinedEvent(_page_for_the_search, _page_for_the_reader)


def _own_worker(output):
    script = ROOT / "wiki" / "overrides" / "assets" / "javascripts" / "search.js"
    return THEME_WORKER.sub(lambda m: '%ssearch.js?v=%s&worker=%s"' % (m.group(1), _digest(script.read_bytes()), m.group(2)), output)


def on_post_page(output, page, config):
    return _own_worker(output)


def on_post_template(output, template_name, config):
    return _own_worker(output)


def on_post_build(config):
    """The theme loads search_index.json with every page. It finds no pages in
    it: they lie in pages.json, for search.js."""
    folder = pathlib.Path(config.site_dir) / "search"
    index = json.loads((folder / "search_index.json").read_text(encoding="utf-8"))
    for name, docs in (("pages.json", index["docs"]), ("search_index.json", [])):
        text = json.dumps({"config": index["config"], "docs": docs}, ensure_ascii=False, separators=(",", ":"))
        (folder / name).write_text(text, encoding="utf-8", newline="\n")


# A drawing goes in as it is written, after the page: an HTML parser would
# lower the case of SVG's names.
DRAWING = re.compile("@@diagram:([0-9a-f]+)@@")


def _diagrams(soup):
    for place in soup.select("div.pf-diagram[data-key]"):
        key = place["data-key"]
        room = soup.new_tag("div")  # which scrolls, inside the card
        room["class"] = "pf-diagram__room"
        room.string = "@@diagram:%s@@" % key
        place.append(room)
        del place["data-key"]
        size = re.match(r'<svg width="(\d+)"', (DIAGRAMS / (key + ".svg")).read_text(encoding="utf-8"))
        if size:
            place["style"] = "--wide: " + size.group(1)
        place["data-search-exclude"] = ""


# ---- Maps ------------------------------------------------------------------

# A diagram with at least this many groups and parts is a map, unless more
# than so many of its parts follow one another in a group.
MAP_GROUPS, MAP_PARTS, MAP_CHAIN = 3, 12, 4
SHAPES = {"([": "])", "[(": ")]", "((": "))", "[[": "]]", "[": "]", "(": ")", "{": "}"}
LINK = re.compile(r'\s*(<?)(?:-->|-\.->|==>|---|~~~|(?:--|-\.|==)\s+(?:"([^"]*)"|(\w[^|"]*?))\s+(?:-->|\.->|==>))'
                  r'\s*(?:\|\s*(?:"([^"]*)"|([^|]*?))\s*\|)?')
PART = re.compile(r"\s*([A-Za-z_]\w*)")


def flowchart(source: str):
    """The groups and parts of a flowchart, or None if it is none.

    Groups are (title, [part ids]), the last one, without a title, holds the
    parts of no group. Parts are {id: (lines, [(id, words, goes both ways)])}.
    """
    lines = [line.strip() for line in source.replace("\r\n", "\n").split("\n")]
    lines = [line for line in lines if line and not line.startswith("%%")]
    if not lines or not re.match(r"(?:graph|flowchart)\b", lines[0]):
        return None
    groups, parts, inside, loose, titles = [], {}, [], [], {}

    def part(text, at):
        match = PART.match(text, at)
        if match is None:
            return None, at
        name, at = match.group(1), match.end()
        words, links = parts.setdefault(name, ([], []))
        shape = next((s for s in SHAPES if text.startswith(s, at)), None)
        if shape:
            at += len(shape)
            quoted = text.startswith('"', at)
            end = text.find('"' if quoted else SHAPES[shape], at + quoted)
            if end < 0:
                return None, at
            words[:] = re.split(r"\s*<br\s*/?>\s*", text[at + quoted:end])
            at = end + quoted + len(SHAPES[shape])
        if not any(name in names for _, names in groups) and name not in loose:
            (inside[-1][1] if inside else loose).append(name)
        return name, at

    def row(text, at):
        """Parts joined by &."""
        names = []
        while True:
            name, at = part(text, at)
            if name is None:
                return None, at
            names.append(name)
            more = re.compile(r"\s*&").match(text, at)
            if more is None:
                return names, at
            at = more.end()

    for line in lines[1:]:
        if re.match(r"(?:style|classDef|class|linkStyle|direction)\b", line):
            continue
        title = re.match(r'subgraph\s+(?:(\w+)\s*\[)?"?([^"\]]+)"?\]?$', line)
        if title:
            inside.append((title.group(2).strip(), []))
            groups.append(inside[-1])
            titles[title.group(1)] = title.group(2).strip()
        elif line == "end":
            inside.pop()
        else:
            names, at = row(line, 0)
            while names and at < len(line) and line[at:].strip():
                link = LINK.match(line, at)
                if link is None:
                    return None
                targets, at = row(line, link.end())
                if targets is None:
                    return None
                if "~~~" not in link.group(0):  # which only sets their places
                    for name in names:
                        words = next((words for words in link.groups()[1:] if words), "")
                        parts[name][1].extend((target, words, bool(link.group(1))) for target in targets)
                names = targets
            if not names:
                return None
    for name in parts.keys() & titles.keys():  # a link to a whole group
        parts[name][0][:] = [titles[name]]
    return groups + ([("", loose)] if loose else []), parts


def diagram_map(source: str):
    """The groups and parts of a flowchart that is better shown as a map, or
    None where a drawing serves better."""
    chart = flowchart(source)
    if chart is None:
        return None
    groups, parts = chart
    groups = [group for group in groups if group[0]]
    if len(groups) < MAP_GROUPS or len(parts) < MAP_PARTS:
        return None
    # A long chain of steps inside one group is a flow: drawn.
    def chain(name, names, seen):
        return 1 + max((chain(target, names, seen | {target}) for target, *_ in parts[name][1]
                        if target in names and target not in seen), default=0)
    if any(chain(name, names, {name}) > MAP_CHAIN for _, names in groups for name in names):
        return None
    return chart


MESSAGE = re.compile(r"(\w+)\s*--?>>?\s*(\w+)\s*:\s*(.*)")


def diagram_words(source: str) -> str:
    """A drawing in words, for somebody who hears the page: each part and where
    it leads, or who tells whom what."""
    rows, names = [], {}
    chart = flowchart(source)
    if chart:
        for lines, links in chart[1].values():
            if links:
                ways = [(_words(chart[1][target][0][0]) if chart[1][target][0] else target) + (" and back" if both else "")
                        + (" (%s)" % _words(words) if words else "") for target, words, both in links]
                rows.append("%s, to %s." % (", ".join(_words(line).rstrip(",") for line in lines), ", ".join(ways)))
    else:
        for line in map(str.strip, source.split("\n")):
            told = MESSAGE.match(line)
            if line.startswith("participant"):
                name, _, title = line[len("participant"):].strip().partition(" as ")
                names[name] = title or name
            elif told:
                rows.append("%s to %s: %s." % (names.get(told.group(1), told.group(1)), names.get(told.group(2), told.group(2)), _words(told.group(3))))
            elif line.startswith("Note"):
                rows.append(_words(line.partition(":")[2]).rstrip(".") + ".")
            elif line.startswith("loop"):
                rows.append(_words(line[len("loop"):]) + ":")
    return "Diagram. " + " ".join(rows)


def _words(text: str) -> str:
    """A label as plain text: its tags gone, its marks set as in print."""
    text = unescape(re.sub(r"<[^>]+>", " ", text))
    text = re.sub(r"\s\.\s", " \u00b7 ", text).replace("->", "\u2192").replace("...", "\u2026").replace("\\\\", "\\")
    return re.sub(r"\s+", " ", text).strip()


def _maps(soup):
    def add(parent, name, text=None, **attributes):
        tag = soup.new_tag(name, attrs={k.replace("_", "-").strip("-"): v for k, v in attributes.items()})
        if text is not None:
            _jointed(soup, tag, _pieces(text) if max(map(len, text.split()), default=0) >= LONG_CODE else [text])
        parent.append(tag)
        return tag

    for place in soup.select("div.pf-map[data-key]"):
        key = place["data-key"]
        del place["data-key"]
        place["data-search-exclude"] = ""
        groups, parts = diagram_map(_state["maps"][key])
        ids = {name: "map-%s-%s" % (key[:6], name.lower().replace("_", "-")) for name in parts}
        for title, names in groups:
            band = add(place, "section", _class="pf-map__band")
            title, _, where = _words(title).partition(". ")
            head = add(band, "p", title, _class="pf-map__title")
            if where:
                add(head, "span", where)
            rows = add(band, "ul")
            for name in names:
                lines, links = parts[name]
                lines = [_words(line) for line in lines] or [name]
                card = add(rows, "li", id=ids[name])
                add(card, "strong", lines[0])
                for line in lines[1:]:
                    add(card, "span", line)
                if links:
                    way = add(card, "p")
                    for at, (target, words, _) in enumerate(links):
                        if at:
                            way.append(", ")
                        add(way, "a", _words((parts[target][0] or [target])[0]), href="#" + ids[target])
                        if words:
                            way.append(" ")
                            add(way, "small", "(%s)" % _words(words))


# ---- Trees, flows and text drawings ----------------------------------------

DRAWN = re.compile(r"[\u2500-\u257f\u2190-\u21ff]|--+[+>]|\+--|^\s*[|v^]\s*$", re.M)


def _text_diagrams(soup):
    for steps in soup.select("div.pf-flow > ol"):
        steps["class"] = ["pf-flow__steps"]
    for block in soup.select("div.highlight"):
        language = [name for name in block["class"] if name.startswith("language-")]
        if language not in ([], ["language-text"]):
            continue
        text = block.get_text().strip("\n")
        roots = docs_trees.read(text)
        if roots:
            block.replace_with(_tree(soup, roots))
        elif DRAWN.search(text) and "\n" in text:
            block["class"].append("pf-drawing")
            block["style"] = "--wide: %d" % max(len(line.rstrip()) for line in text.split("\n"))


def _tree(soup, roots):
    def branch(nodes):
        rows = soup.new_tag("ul")
        for node in nodes:
            item, row = soup.new_tag("li"), soup.new_tag("div", attrs={"class": "pf-tree__row"})
            name = soup.new_tag("code")
            _jointed(soup, name, _pieces(node.name))
            row.append(name)
            if node.note:
                note = soup.new_tag("span")
                _jointed(soup, note, _pieces(_turn(node.note)))
                row.extend([" ", note])
            item.append(row)
            if node.children:
                item.append(branch(node.children))
            rows.append(item)
        return rows

    tree = soup.new_tag("div", attrs={"class": "pf-tree"})
    names = docs_trees.name_width(roots)
    if names:
        tree["style"] = "--name: %d" % names
    tree.append(branch(roots))
    return tree


def _videos(soup):
    for video in soup.select("figure.pf-video video"):
        video["preload"] = video.get("preload") or "none"


# ---- Links -----------------------------------------------------------------

def _links(soup, page):
    for link in soup.find_all("a", href=True):
        href = link["href"]
        for start in (ORIGIN + "/docs/", "/docs/"):
            if href.startswith(start):
                link["href"] = _relative("/docs/" + href[len(start):], page)
                break


# ---- Pictures --------------------------------------------------------------

def _source_of(src: str, page, files):
    """The file a picture's address names, and its path from the docs root."""
    if re.match(r"^[a-z]+:|^/|^#", src):
        return None, None
    # MkDocs has made the address relative to the page's own folder.
    path = posixpath.normpath(posixpath.join(page.url or ".", src))
    file = files.get_file_from_path(path)
    if file is None or not file.abs_src_path or not os.path.isfile(file.abs_src_path):
        return None, None
    return file, path


def _size(path: str):
    with _lock:
        if path not in _state["pictures"]:
            with Image.open(path) as image:
                _state["pictures"][path] = image.size
        return _state["pictures"][path]


def _shown(path: str, width: int):
    """How wide the program shows what the picture shows, in CSS pixels. A
    capture of Windows states its scale. One without it is taken at 200%."""
    with Image.open(path) as image:
        dpi = image.info.get("dpi", (192,))[0]
    return round(width * 96 / dpi) if dpi > 97 else width


def _wanted(source: str, target: str, width: int, crop=None):
    """Ask for a drawn size. It is made once, after all pages are read."""
    _state["new_files"][target] = (source, width, crop)
    return target


def _missing(image, page):
    log.warning("%s: the picture %s is not in the docs", page.file.src_uri, image["src"])
    if os.environ.get("PADFORGE_DOCS_DRAFT") == "1":
        # Its place, for a look at pages whose pictures are still to be taken.
        image["src"] = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="
        image["width"], image["height"], image["style"] = "960", "600", "background: #18202e"


def _figures(soup, page, files):
    first = True
    for image in soup.find_all("img", src=True):
        if image.find_parent(class_=["pf-cards", "pf-hero", "pf-other"]):
            continue
        parent = image.parent
        alone = parent is not None and parent.name == "p" and _only_child(parent, "img") is image
        file, path = _source_of(image["src"], page, files)
        if file is None:
            if alone:
                _missing(image, page)
            continue
        width, height = _size(file.abs_src_path)
        image["width"], image["height"] = str(width), str(height)
        image["decoding"] = "async"
        if not first:
            image["loading"] = "lazy"
        first = False
        if not alone:
            continue
        bare = "bare" in (image.get("class") or [])
        for name in ("alt", "title"):
            if image.get(name):
                image[name] = _turn(image[name])
        caption = image.get("title") or image.get("alt") or ""
        figure = soup.new_tag("figure", attrs={"class": "pf-figure"})
        phone = PHONE[0] <= max(width, height) / min(width, height) <= PHONE[1]
        if phone:
            figure["class"].append("pf-figure--phone")
        most = min(round(TALL * width / height), _shown(file.abs_src_path, width))
        figure["style"] = "--ratio: %.4f; --most: %dpx" % (width / height, most)
        if height > width and most <= BESIDE:
            figure["class"].append("pf-figure--upright")
        # A window of the program has square corners in the file and an 8 DIP
        # corner on the screen. The style sheet draws it from this number.
        elif width >= 1600 and not phone:
            figure["class"].append("pf-figure--window")
            figure["style"] += "; --shot: %d" % width
        parent.replace_with(figure)
        link = soup.new_tag("a", attrs={"class": "pf-zoom", "href": image["src"]})
        picture = _picture(soup, image, file, path, page, width, height, most)
        link.append(picture)
        figure.append(link)
        if image.get("title"):
            del image["title"]
        if caption and not bare:
            note = soup.new_tag("figcaption")
            note.string = caption
            figure.append(note)
            if caption == image.get("alt"):
                image["alt"] = ""
                link["aria-label"] = "Open the picture: " + caption
        else:
            link["aria-label"] = "Open the picture"
    for figure in soup.select("figure.pf-figure--upright"):
        before = figure.find_previous_sibling()
        between = figure.previous_sibling
        if before is None or "pf-figure--upright" not in (before.get("class") or []) and "pf-pair" not in (before.get("class") or []):
            continue
        if isinstance(between, NavigableString) and between.strip():
            continue
        if "pf-pair" not in before["class"]:
            before = before.wrap(soup.new_tag("div", attrs={"class": "pf-pair"}))
        before.append(figure.extract())


def _picture(soup, image, file, path, page, width, height, most):
    """The image with its smaller sizes in front of it."""
    stem = posixpath.splitext(path)[0]
    sizes = [w for w in FIGURE_WIDTHS if w < width]
    if not sizes or not file.abs_src_path.lower().endswith((".png", ".webp", ".jpg", ".jpeg")):
        return image.extract() if image.parent else image
    names = [(_wanted(file.abs_src_path, "%s-%d.avif" % (stem, w), w), w) for w in sizes]
    if width <= FIGURE_WIDTHS[-1]:
        names.append((_wanted(file.abs_src_path, "%s-%d.avif" % (stem, width), width), width))
    here = posixpath.dirname(image["src"])
    picture = soup.new_tag("picture")
    picture.append(soup.new_tag("source", attrs={
        "type": "image/avif",
        "srcset": ", ".join("%s %dw" % (posixpath.join(here, posixpath.basename(n)), w) for n, w in names),
        "sizes": "(min-width: 48em) %dpx, 100vw" % min(750, most),
    }))
    picture.append(image.extract() if image.parent else image)
    return picture


def _drawn_by_the_site(soup, image, page, sizes):
    """A picture of padforge.org itself, with every size its build has made."""
    file = ROOT / image["src"].lstrip("/")
    if not file.is_file():
        log.warning("%s: the site has no picture %s", page.file.src_uri, image["src"])
        return image
    width, height = _size(str(file))
    image["width"], image["height"], image["decoding"] = str(width), str(height), "async"
    drawn = sorted(int(m.group(1)) for m in (re.fullmatch(re.escape(file.stem) + r"-(\d+)\.avif", other.name)
                                             for other in file.parent.glob(file.stem + "-*.avif")) if m)
    if not drawn:
        return image
    stem = image["src"].rsplit(".", 1)[0]
    picture = image.wrap(soup.new_tag("picture"))
    picture.insert(0, soup.new_tag("source", attrs={
        "type": "image/avif", "srcset": ", ".join("%s-%d.avif %dw" % (stem, w, w) for w in drawn), "sizes": sizes}))
    return picture


def _cut(image, page, files):
    """A picture of a card: a part of a file of the docs, in two sizes."""
    file, path = _source_of(image["src"], page, files)
    crop, ratio, draw = image.get("crop"), image.get("ratio", "16 10"), image.get("draw", "960")
    for name in ("crop", "ratio", "draw"):
        if image.has_attr(name):
            del image[name]
    if file is None:
        _missing(image, page)
        return
    width, height = _size(file.abs_src_path)
    box = None
    if crop:
        # crop="x y w": percent of the picture's width, x and w from the left
        # edge, y from the top in percent of its height. ratio="16 10" is the
        # shape, 16 by 10 when left out. draw="960" is the largest width.
        x, y, w = (float(n) for n in crop.split())
        rx, ry = (float(n) for n in ratio.split())
        left, top, wide = width * x / 100, height * y / 100, width * w / 100
        box = tuple(round(n) for n in (left, top, left + wide, top + wide * ry / rx))
        if box[2] > width or box[3] > height:
            log.warning("%s: the crop of %s runs past the picture (%s of %sx%s)",
                        page.file.src_uri, image["src"], box, width, height)
        width, height = box[2] - box[0], box[3] - box[1]
    largest = min(int(draw), width)
    stem = posixpath.splitext(path)[0] + "-" + _digest(repr((box, largest)).encode())[:6]
    names = {w: _wanted(file.abs_src_path, stem + mark, w, box)
             for w, mark in ((max(1, largest // 2), "-s.avif"), (largest, ".avif"))}
    here = posixpath.dirname(image["src"])
    image["srcset"] = ", ".join("%s %dw" % (posixpath.join(here, posixpath.basename(n)), w) for w, n in names.items())
    image["src"] = posixpath.join(here, posixpath.basename(names[largest]))
    image["sizes"] = CARD_SIZES
    image["width"], image["height"] = str(largest), str(round(height * largest / width))
    image["decoding"] = "async"


CARD_SIZES = "(min-width: 76.25em) 440px, (min-width: 45em) 48vw, 94vw"


def _cards(soup, page, files):
    """Markdown lists in <div class="pf-cards" markdown> are cards."""
    for part in soup.select("div.pf-hero, div.pf-other"):
        for image in part.find_all("img", src=True):
            top = "pf-hero" in part["class"]
            kind = image.get("class") or ["pf-hero__picture"]
            if image.has_attr("class"):
                del image["class"]
            sizes = "(min-width: 60em) %s, 110vw" % ("96vw" if "pf-hero__picture--wide" in kind else "min(62vw, 893px)")
            image["fetchpriority" if top else "loading"] = "high" if top else "lazy"
            picture = _drawn_by_the_site(soup, image, page, sizes)
            holder = picture.parent
            if holder is not part and holder.name == "p" and not _text(holder):
                holder.name, holder["class"] = "div", kind
            else:
                picture.wrap(soup.new_tag("div", attrs={"class": kind}))
    for grid in soup.select("div.pf-cards"):
        for steps in grid.find_all("ol", recursive=False):
            steps["class"] = ["pf-steps"]
        for item in grid.select("ul > li, ol > li"):
            # The picture leaves its paragraph, so the card is picture, title,
            # line, whatever blank lines the page has between them. It may be
            # a span with a class of its own, which holds one picture or more.
            image = item.find("img", src=True)
            if image is None:
                continue
            art = image.find_parent("span") or image
            holder = art.parent
            frame = soup.new_tag("span", attrs={"class": "pf-card-picture"})
            item.insert(0, frame)
            frame.append(art.extract())
            if holder is not item and holder.name == "p" and not _text(holder) and not holder.find("img"):
                holder.decompose()
        for image in grid.find_all("img", src=True):
            image["loading"] = "lazy"
            if image["src"].startswith("/assets/"):
                several = image.find_parent(class_="pf-lineup") is not None
                _drawn_by_the_site(soup, image, page, "(min-width: 45em) 320px, 47vw" if several else CARD_SIZES)
            else:
                _cut(image, page, files)


def _draw(job):
    source, width, crop = job
    data = pathlib.Path(source).read_bytes()
    key = _digest(data) + _digest(repr((width, crop, sorted(AVIF.items()))).encode())
    kept = CACHE / key[:2] / (key + ".avif")
    if kept.is_file():
        return kept.read_bytes()
    with Image.open(io.BytesIO(data)) as image:
        image = image.convert("RGBA" if image.mode in ("RGBA", "LA", "P") else "RGB")
        if crop:
            image = image.crop(crop)
        if image.width != width:
            image = image.resize((width, round(image.height * width / image.width)), Image.Resampling.LANCZOS)
        if image.mode == "RGBA" and image.getextrema()[3][0] == 255:
            image = image.convert("RGB")
        out = io.BytesIO()
        image.save(out, **AVIF)
    kept.parent.mkdir(parents=True, exist_ok=True)
    part = kept.with_suffix(".%d.part" % threading.get_ident())
    part.write_bytes(out.getvalue())
    os.replace(part, kept)
    return out.getvalue()


def _draw_pictures(files, config):
    jobs = {t: j for t, j in _state["new_files"].items() if files.get_file_from_path(t) is None}
    if not jobs:
        return
    for target, drawn in zip(jobs, _pool.map(_draw, jobs.values())):
        files.append(File.generated(config, target, content=drawn, inclusion=InclusionLevel.INCLUDED))
    log.info("Pictures: %d drawn sizes", len(jobs))
