#!/usr/bin/env python3
"""Write specs.html, 404.html and the comparison on the home page.

    python tools/build_specs.py

tools/data/specs.md holds the text of the specifications:

    # Section {id}
    ## Feature
    Paragraphs, with [links](/docs/...) and figures such as {devices}.

A figure takes its value from _facts.json and stays marked in the page, so
tools/stamp_facts.py can change it later without this script. The header and
the footer of both pages are the home page's. tools/data/compare.md holds the
comparison.

The run stops when a figure is unknown, when two features carry the same
name, or when two of them say the same thing in other words.
"""
import html, io, itertools, json, os, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DATA = os.path.join(ROOT, "tools", "data")
FACTS = json.load(io.open(os.path.join(ROOT, "_facts.json"), encoding="utf-8"))
HOME = os.path.join(ROOT, "index.html")

DOWNLOAD = "https://github.com/hifihedgehog/PadForge/releases/latest"
IMAGE = "https://github.com/hifihedgehog/PadForge-Embedded/releases/latest"


def read(*path):
    return io.open(os.path.join(*path), encoding="utf-8", newline="").read().replace("\r\n", "\n")


def write(path, text):
    io.open(path, "w", encoding="utf-8", newline="").write(text)


# ── Text to HTML ───────────────────────────────────────────────────

def figure(m):
    name = m.group(1)
    if name not in FACTS:
        raise SystemExit("no figure named " + name)
    return '<span data-fact="%s">%s</span>' % (name, FACTS[name])


def inline(text):
    text = html.escape(text, quote=False).replace("'", "\u2019")
    text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<a href="\2">\1</a>', text)
    return re.sub(r"\{([a-z-]+)\}", figure, text)


def plain(text):
    return re.sub(r"<[^>]+>", " ", text)


def slug(title):
    s = re.sub(r"\{[a-z-]+\}", "", title).replace("\u2019", "")
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def sections():
    out = []
    for block in re.split(r"(?m)^# ", read(DATA, "specs.md"))[1:]:
        head, body = block.split("\n", 1)
        m = re.match(r"(.+?) \{([a-z-]+)\}$", head)
        rows = []
        for part in re.split(r"(?m)^## ", body)[1:]:
            title, text = part.split("\n", 1)
            paras = [" ".join(p.split("\n")) for p in text.strip().split("\n\n")]
            rows.append((title.strip(), paras))
        out.append((m.group(1), m.group(2), rows))
    return out


def check(secs):
    rows = [(t, " ".join(p)) for _, _, rs in secs for t, p in rs]
    ids = [slug(t) for t, _ in rows] + [i for _, i, _ in secs]
    twice = sorted({i for i in ids if ids.count(i) > 1})
    if twice:
        raise SystemExit("the same name twice: " + ", ".join(twice))
    words = lambda s: set(re.findall(r"[a-z0-9]{4,}", s.lower()))
    for (t1, d1), (t2, d2) in itertools.combinations(rows, 2):
        a, b = words(d1), words(d2)
        if a and b and len(a & b) / len(a | b) > 0.32:
            raise SystemExit("two features say the same thing: %r and %r" % (t1, t2))


def row(title, paras):
    return '<article class="sp-row" id="%s"><h3>%s</h3>%s</article>' % (
        slug(title), inline(title), "".join("<p>%s</p>" % inline(p) for p in paras))


def fold(title, paras):
    return '<details class="fold sp-row" id="%s"><summary>%s</summary><div>%s</div></details>' % (
        slug(title), inline(title), "".join("<p>%s</p>" % inline(p) for p in paras))


# ── The comparison ─────────────────────────────────────────────────

def comparison():
    text = read(DATA, "compare.md")
    lines = [l for l in text.split("\n") if l.startswith("|")]
    cells = [[c.strip() for c in l.strip("|").split("|")] for l in lines]
    note = text[text.rindex("|") + 1:].strip()
    return cells[0], cells[2:], note


def table(head, rows, columns):
    def cell(i, c):
        us, name = ' class="us"' if i == 1 else "", ' data-l="%s"' % head[i]
        if c == "-":
            return '<td class="no"%s><span aria-hidden="true">\u2013</span><span class="vh">Not listed</span></td>' % name
        return "<td%s%s>%s</td>" % (us, name, inline(c))
    out = ['<table class="cmp">', "  <thead><tr><td></td>" + "".join(
        '<th scope="col"%s>%s</th>' % (' class="us"' if i == 1 else "", inline(head[i])) for i in columns) + "</tr></thead>", "  <tbody>"]
    for r in rows:
        out.append('    <tr><th scope="row">%s</th>%s</tr>' % (inline(r[0].lstrip("* ")), "".join(cell(i, r[i]) for i in columns)))
    return "\n".join(out + ["  </tbody>", "</table>"])


# ── At a glance: the two products side by side ─────────────────────

GLANCE = [
    ("Version", "{version}", "{embedded-version}"),
    ("Runs on", "Windows 10 and 11 on x64, Windows 11 on ARM64", "Raspberry Pi 4 Model B, 400, 5, 500 and 500+"),
    ("The download", "One zip with PadForge.exe in it, {size}", "An image for a memory card, about {image-size}"),
    ("On the PC you play on", "PadForge and its driver", "Nothing to install. One USB-C cable reaches it"),
    ("Where you set it up", "In its window", "On a web page, from a phone or any computer"),
    ("Virtual controllers at once", "{slots}", "One Xbox controller, three DualSense controllers with their speakers, or seven others"),
    ("How often it reads your controllers", "Up to {polling} times a second", "1,000 times a second on a Raspberry Pi 400"),
    ("Remote Play", "Sends this PC\u2019s screen to up to four devices", "Shows your PC\u2019s screen on a TV at the Pi"),
    ("Languages", "{languages}", "{languages}"),
    ("Price", "Free", "Free"),
    ("License", "CC BY-NC-SA 4.0", "CC BY-NC-SA 4.0"),
]


def glance():
    out = ['<table class="glance">',
           '  <thead><tr><td></td><th scope="col">PadForge for Windows</th><th scope="col">PadForge Embedded</th></tr></thead>', "  <tbody>"]
    for name, a, b in GLANCE:
        out.append('    <tr><th scope="row">%s</th><td>%s</td><td>%s</td></tr>' % (inline(name), inline(a), inline(b)))
    return "\n".join(out + ["  </tbody>", "</table>"])


# ── The page ───────────────────────────────────────────────────────

PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>PadForge 7 specifications</title>
<meta name="description" content="%(description)s">
<link rel="canonical" href="https://padforge.org/specs.html">
<meta name="theme-color" content="#0a0e15">
<meta property="og:type" content="website">
<meta property="og:site_name" content="PadForge">
<meta property="og:url" content="https://padforge.org/specs.html">
<meta property="og:title" content="PadForge 7 specifications">
<meta property="og:description" content="%(description)s">
<meta property="og:image" content="https://padforge.org/assets/social/padforge.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="%(alt)s">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="PadForge 7 specifications">
<meta name="twitter:description" content="%(description)s">
<meta name="twitter:image" content="https://padforge.org/assets/social/padforge.jpg">
<meta name="twitter:image:alt" content="%(alt)s">
<link rel="icon" type="image/png" sizes="64x64" href="/assets/icon-64.png">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/shell.css?v=7">
<link rel="stylesheet" href="/assets/site.css?v=7">
<link rel="stylesheet" href="/assets/specs.css?v=7">
<script>document.documentElement.classList.add("js", matchMedia("(prefers-reduced-motion: reduce)").matches ? "calm" : "move");</script>
<script src="/assets/site.js?v=7" defer></script>
<script src="/assets/specs.js?v=7" defer></script>
</head>
<body class="specs">

<!-- tools/build_specs.py writes this page. The text is in tools/data/specs.md,
     the comparison in tools/data/compare.md. -->

<a class="sh-skip" href="#main">Skip to the content</a>

%(header)s

<main id="main">

<div class="sp-top wrap">
  <h1 class="t-hero">Everything, in full.</h1>
  <p class="t-lede">What PadForge 7 and PadForge Embedded do, with the numbers and the limits.</p>
</div>

<section class="wrap" id="glance" aria-label="The two products side by side">
%(glance)s
</section>

<div class="sp-mark" id="spMark"></div>
<div class="sp-bar" id="spBar">
  <div class="wrap">
    <div class="sp-find">
      <label class="vh" for="spFind">Find a feature</label>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>
      <input type="search" id="spFind" placeholder="Find a feature" autocomplete="off" spellcheck="false" enterkeyhint="search">
      <span class="sp-hits" id="spHits" role="status"></span>
    </div>
    <nav class="sp-nav" id="spNav" aria-label="Sections">%(nav)s</nav>
  </div>
</div>

%(sections)s

<section class="sp" id="comparison" aria-labelledby="comparison-h">
  <div class="wrap">
    <h2 class="sp-h" id="comparison-h">Beside other tools</h2>
    <div class="cmp-scroll" tabindex="0" role="region" aria-labelledby="comparison-h">
%(table)s
    </div>
    <p class="cmp-note">%(note)s A dash means that the project\u2019s documentation does not list the feature.</p>
  </div>
</section>

%(questions)s

<section class="sp-end wrap" aria-label="Download">
  <p class="actions"><a class="btn btn-ember" href="%(download)s">Download for Windows</a><a class="btn btn-steel" href="%(image)s">Get the image for a Pi</a></p>
  <p class="fine">PadForge <span data-fact="version">%(version)s</span>, <span data-fact="size">%(size)s</span>. Every step is in the <a href="/docs/">documentation</a>.</p>
</section>

</main>

%(footer)s
</body>
</html>
"""

SECTION = """<section class="sp" id="%s" aria-labelledby="%s-h">
  <div class="wrap sp-in">
    <h2 class="sp-h" id="%s-h">%s</h2>
    <div class="%s">
      %s
    </div>
  </div>
</section>"""


# What GitHub Pages answers with for every address that has no page.
LOST = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Page not found | PadForge</title>
<script>
/* Four large films have moved to the site's second address. */
(function () {
    var film = /^\\/assets\\/film\\/(padforge-(?:7\\.0|embedded)(?:-christmas)?\\.mp4)$/.exec(location.pathname);
    if (film) location.replace("https://hifihedgehog.github.io/padforge-media/film/" + film[1]);
})();
</script>
<meta name="robots" content="noindex">
<meta name="theme-color" content="#0a0e15">
<link rel="icon" type="image/png" sizes="64x64" href="/assets/icon-64.png">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/shell.css?v=7">
<link rel="stylesheet" href="/assets/site.css?v=7">
<style>
/* The two halves of the home page, apart. */
.lost { position: relative; display: flex; flex-direction: column; justify-content: flex-end; min-height: max(560px, calc(100 * var(--svh) - var(--sh-h))); padding-bottom: clamp(36px, calc(6 * var(--svh)), 64px); overflow: hidden; overflow: clip; }
.lost { --svh: 1vh; }
@supports (height: 1svh) { .lost { --svh: 1svh; } }
.lost-art { position: absolute; left: 50%%; top: 42%%; width: min(118vw, calc(128 * var(--svh)), 1500px); aspect-ratio: 16 / 9; transform: translate(-50%%, -56%%); }
.lost-art img { position: absolute; inset: 0; width: 100%%; height: 100%%; object-fit: cover; }
.lost-art img:first-child { clip-path: inset(0 50%% 0 0); transform: translateX(-8%%) rotate(-5deg); }
.lost-art img:last-child { clip-path: inset(0 0 0 50%%); transform: translateX(8%%) rotate(5deg); }
.lost-copy { position: relative; display: grid; gap: 18px; justify-items: start; }
.lost-copy .actions { margin-top: 8px; }
</style>
<script src="/assets/site.js?v=7" defer></script>
</head>
<body>

<!-- tools/build_specs.py writes this page. -->

<a class="sh-skip" href="#main">Skip to the content</a>

%(header)s

<main id="main">
<section class="lost" aria-labelledby="lost-h">
  <div class="lost-art" aria-hidden="true"><img src="/assets/hero/seam.jpg" srcset="/assets/hero/seam-900.avif 900w, /assets/hero/seam-1400.avif 1400w, /assets/hero/seam-2200.avif 2200w" sizes="min(118vw, 128svh, 1500px)" width="1400" height="788" alt=""><img src="/assets/hero/seam.jpg" srcset="/assets/hero/seam-900.avif 900w, /assets/hero/seam-1400.avif 1400w, /assets/hero/seam-2200.avif 2200w" sizes="min(118vw, 128svh, 1500px)" width="1400" height="788" alt=""></div>
  <div class="wrap lost-copy">
    <h1 class="t-hero" id="lost-h">No page here.</h1>
    <p class="t-lede">The address may be mistyped, or the page has moved.</p>
    <p class="actions"><a class="btn btn-ember" href="/">Go to the home page</a><a class="btn btn-steel" href="/docs/">Open the documentation</a></p>
  </div>
</section>
</main>

%(footer)s
</body>
</html>
"""


def shell(home, here="", pictures=False):
    """The home page's header and footer, with the entry of the page picked."""
    header = re.search(r'<header class="sh".*?</header>', home, re.S).group(0).replace(' data-clear', '').replace(' aria-current="page"', '')
    footer = re.search(r'<footer class="sf">.*?</footer>', home, re.S).group(0)
    # No screenshot of the program is on a page without pictures.
    if not pictures:
        footer = re.sub(r"\n      <p>Screenshots show the Sonic.*?</p>", "", footer)
    if here:
        header, footer = (s.replace(here, here.replace('">', '" aria-current="page">')) for s in (header, footer))
    return header, footer


def main():
    secs = sections()
    check(secs)
    home = read(HOME)
    header, footer = shell(home)
    write(os.path.join(ROOT, "404.html"), LOST % {"header": header, "footer": footer})
    header, footer = shell(home, '<a href="/specs.html">Specifications</a>')
    # No render is on this page.
    footer = re.sub(r"\n      <p>The 3D controllers in the pictures.*?</p>", "", footer)

    out = {}
    for title, sid, rows in secs:
        make = fold if sid == "faq" else row
        out[sid] = SECTION % (sid, sid, sid, inline(title), "folds" if sid == "faq" else "sp-rows",
                              "\n      ".join(make(t, p) for t, p in rows))
    questions = out.pop("faq")
    names = [(sid, title) for title, sid, _ in secs]
    names.insert(len(names) - 1, ("comparison", "Beside other tools"))
    head, rows, note = comparison()

    page = PAGE % {
        "description": "Every feature of PadForge 7 for Windows and of PadForge Embedded, with the numbers and the limits, and PadForge beside x360ce, reWASD, DS4Windows and Steam Input.",
        "alt": "Half a white DualSense and half a dark Xbox controller joined by a line of molten metal. Any input. Any controller. Any screen.",
        "header": header, "footer": footer, "glance": glance(),
        "nav": "".join('<a href="#%s">%s</a>' % (i, inline(t)) for i, t in names),
        "sections": "\n\n".join(out.values()), "questions": questions,
        "table": table(head, rows, range(1, len(head))), "note": inline(note),
        "download": DOWNLOAD, "image": IMAGE, "version": FACTS["version"], "size": FACTS["size"],
    }
    write(os.path.join(ROOT, "specs.html"), page)

    # The home page has the rows with a star.
    short = table(head, [r for r in rows if r[0].startswith("*")], range(1, len(head)))
    new, n = re.subn(r'<table class="cmp">.*?</table>', lambda m: short.replace("\n", "\n      "), home, flags=re.S)
    if n != 1:
        raise SystemExit("the home page has %d comparison tables" % n)
    if new != home:
        write(HOME, new)

    print("specs.html: %d features and questions in %d sections" % (sum(len(r) for _, _, r in secs), len(secs)))
    print("comparison: %d rows, %d of them on the home page" % (len(rows), short.count("<th scope=\"row\">")))
    print("words: %d" % len(plain(page[page.index("<main"):]).split()))


if __name__ == "__main__":
    main()
