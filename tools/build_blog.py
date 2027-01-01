#!/usr/bin/env python3
"""Write the blog: blog/index.html, a page for every post and blog/feed.xml.

    python tools/build_blog.py                    into blog/
    python tools/build_blog.py --draft <folder>   into <folder>/blog, unfinished posts too, to look at

A post is one file, tools/data/blog/<name>.md, and its page is /blog/<name>/.
It begins with four lines, then comes the text in Markdown:

    title: PadForge and I share a birthday
    date: 2027-01-01
    summary: What the list, the feed and the preview of a link say about it.
    picture: sixteen

A picture stands alone in its paragraph: ![What it shows](name "Its caption").
With {zoom} behind it a click opens it at full size, for a screenshot. The
files come from tools/build_media.py --src <masters> --only blog. A link that
stands alone in its paragraph becomes a button. Straight quotes become curly.

[[A question]] in a paragraph of its own marks a place that waits for the
writer's words. --draft shows it, and a run without --draft stops there. Both
stop at a picture that is missing, at a link into padforge.org that leads
nowhere, at a straight quote and at an invisible character.
"""
import argparse, datetime, glob, html, json, os, re

import markdown
from PIL import Image

from build_specs import ROOT, read, shell, write

SITE = "https://padforge.org"
POSTS = os.path.join(ROOT, "tools", "data", "blog")
NAME = "Notes from the developer."
ABOUT = "News and stories from the developer of PadForge."
HIDDEN = re.compile("[\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]")

HEAD = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>%(title)s | PadForge</title>
<meta name="description" content="%(summary)s">
<link rel="canonical" href="%(url)s">
<link rel="alternate" type="application/rss+xml" title="PadForge blog" href="/blog/feed.xml">
<meta name="theme-color" content="#0a0e15">
<meta property="og:type" content="%(kind)s">
<meta property="og:site_name" content="PadForge">
<meta property="og:url" content="%(url)s">
<meta property="og:title" content="%(title)s">
<meta property="og:description" content="%(summary)s">
<meta property="og:image" content="%(card)s">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="%(alt)s">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="64x64" href="/assets/icon-64.png">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/shell.css?v=7">
<link rel="stylesheet" href="/assets/site.css?v=7.1">
<link rel="stylesheet" href="/assets/blog.css?v=1">
<script>document.documentElement.classList.add("js", matchMedia("(prefers-reduced-motion: reduce)").matches ? "calm" : "move");</script>
<script src="/assets/site.js?v=7" defer></script>
%(data)s</head>
<body class="bl">

<!-- tools/build_blog.py writes this page. The posts are in tools/data/blog/. -->

<a class="sh-skip" href="#main">Skip to the content</a>

%(header)s

<main id="main">
%(main)s
</main>

%(footer)s

<dialog class="zoom" id="zoomBox" aria-label="Picture">
  <button type="button" class="cinema-x" data-close aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
  <img src="data:," alt="" id="zoomImg">
  <p id="zoomCap"></p>
</dialog>

</body>
</html>
"""

ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>'


def block(text):
    """Markdown as HTML. Quotes become curly, a dash stays what it is."""
    return markdown.markdown(text, extensions=["smarty"], extension_configs={"smarty": {"smart_dashes": False}})


def inline(text):
    """One paragraph of Markdown, without its <p>, with curly quotes."""
    return re.sub(r"^<p>|</p>$", "", block(text))


def attribute(text):
    """Plain text for an attribute, with curly quotes."""
    return html.escape(html.unescape(re.sub(r"<[^>]+>", "", inline(text))))


class Post:
    def __init__(self, path):
        self.name = os.path.basename(path)[:-3]
        head, self.text = read(path).split("\n\n", 1)
        field = dict(re.match(r"(\w+): (.+)", line).groups() for line in head.split("\n"))
        self.title, self.summary, self.picture = field["title"], field["summary"], field["picture"]
        self.date = datetime.date.fromisoformat(field["date"])
        self.day = "%s %d, %d" % (self.date.strftime("%B"), self.date.day, self.date.year)
        self.address = "/blog/%s/" % self.name
        self.alts = dict((n, a) for a, n in re.findall(r"(?m)^!\[(.+?)\]\(([a-z0-9-]+)", self.text))
        if self.picture not in self.alts:
            raise SystemExit("%s: its picture %r is not in the text" % (self.name, self.picture))
        self.open = re.findall(r"(?m)^\[\[(.+)\]\]$", self.text)

    def image(self, name, alt, sizes, first=False):
        """The picture in the widths that tools/build_media.py made of it."""
        base = os.path.join(ROOT, "assets", "blog", self.name, name)
        wide = sorted((int(re.search(r"-(\d+)\.avif$", f).group(1)) for f in glob.glob(glob.escape(base) + "-[0-9]*.avif")))
        if not wide or not os.path.exists(base + ".jpg"):
            raise SystemExit("%s: no files for the picture %r" % (self.name, name))
        with Image.open(base + ".jpg") as im:
            w, h = im.size
        at = "/assets/blog/%s/%s" % (self.name, name)
        return '<picture><source type="image/avif" srcset="%s" sizes="%s"><img src="%s.jpg" width="%d" height="%d" alt="%s" %s></picture>' % (
            ", ".join("%s-%d.avif %dw" % (at, x, x) for x in wide), sizes, at, w, h, attribute(alt),
            'fetchpriority="high"' if first else 'loading="lazy" decoding="async"')

    def body(self):
        """The text as HTML. Pictures, buttons and open questions are paragraphs of their own."""
        out, first = [], True
        for part in re.split(r"\n{2,}", self.text.strip()):
            pic = re.match(r'!\[(.+?)\]\(([a-z0-9-]+)(?: "(.+)")?\)( \{zoom\})?$', part)
            button = re.match(r"\[([^\]]+)\]\((\S+)\)$", part)
            ask = re.match(r"\[\[(.+)\]\]$", part)
            if pic:
                alt, name, caption, zoom = pic.groups()
                img = self.image(name, alt, "(max-width: 1180px) 100vw, 1120px", first)
                if zoom:
                    large = re.findall(r"(\S+) \d+w", img)[-1]
                    img = '<button type="button" class="bl-open" data-zoom="%s">%s</button>' % (large, img)
                out.append('<figure class="bl-pic">%s%s</figure>' % (img, "<figcaption>%s</figcaption>" % inline(caption) if caption else ""))
                first = False
            elif button:
                out.append('<p class="actions"><a class="btn btn-ember" href="%s">%s</a></p>' % (button.group(2), inline(button.group(1))))
            elif ask:
                # Only a draft shows one, so its look is not in the site's style sheet.
                out.append('<p style="padding: 18px 22px; border: 2px dashed #ff6b2c; border-radius: 14px; background: #121925">'
                           '<b>This place waits for you.</b><br>%s</p>' % inline(ask.group(1)))
            else:
                out.append(block(part))
        return "\n".join(out)

    def card(self):
        """The preview of a link, 1200x630, cut from the post's own picture."""
        at = "/assets/blog/%s/card.jpg" % self.name
        src, dst = os.path.join(ROOT, "assets", "blog", self.name, self.picture + ".jpg"), ROOT + at
        if not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(src):
            with Image.open(src) as im:
                k = max(1200 / im.width, 630 / im.height)
                im = im.convert("RGB").resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
                x, y = (im.width - 1200) // 2, (im.height - 630) // 2
                im.crop((x, y, x + 1200, y + 630)).save(dst, quality=86, optimize=True, progressive=True)
        return SITE + at


def page(header, footer, main, title, summary, address, card, alt, kind="website", data=""):
    return HEAD % {"title": attribute(title), "summary": attribute(summary), "url": SITE + address, "card": card, "alt": attribute(alt),
                   "kind": kind, "data": data, "header": header, "footer": footer, "main": main}


def post_page(post, header, footer, older, newer):
    data = {"@context": "https://schema.org", "@type": "BlogPosting", "headline": post.title, "description": post.summary,
            "image": post.card(), "datePublished": post.date.isoformat(), "url": SITE + post.address, "inLanguage": "en-US", "isAccessibleForFree": True,
            "author": {"@type": "Person", "name": "hifihedgehog", "url": "https://github.com/hifihedgehog"},
            "publisher": {"@type": "Organization", "name": "PadForge", "url": SITE + "/", "logo": SITE + "/assets/icon-192.png"}}
    near = "".join('<a href="%s"><span>%s</span> %s</a>' % (p.address, word, inline(p.title)) for p, word in ((older, "Before this"), (newer, "After this")) if p)
    main = """<article class="bl-post">
<header class="bl-top">
  <p class="bl-by"><time datetime="%s">%s</time> <span>hifihedgehog, the developer of PadForge</span></p>
  <h1 class="t-1">%s</h1>
  <p class="t-lede">%s</p>
</header>
%s
</article>
<nav class="bl-near" aria-label="Posts">%s<p class="more"><a href="/blog/">All posts%s</a></p></nav>""" % (
        post.date.isoformat(), post.day, headline(post.title), inline(post.summary), post.body(), near, ARROW)
    return page(header.replace('<a href="/blog/" aria-current="page">', '<a href="/blog/" aria-current="true">'), footer, main, post.title, post.summary,
                post.address, post.card(), post.alts[post.picture], "article",
                '<script type="application/ld+json">\n%s\n</script>\n' % json.dumps(data, indent=1, ensure_ascii=False).replace("<", "\\u003c"))


def headline(title):
    """A headline of this size ends with a full stop, unless it has an end already."""
    return inline(title if title[-1] in ".!?" else title + ".")


def list_page(posts, header, footer):
    rows = []
    for i, p in enumerate(posts):
        size = "(max-width: 1180px) 100vw, 1120px" if i == 0 else "(max-width: 760px) 100vw, 400px"
        rows.append("""<article class="%s">
  <a class="bl-look" href="%s" tabindex="-1" aria-hidden="true">%s</a>
  <div>
    <p class="bl-by"><time datetime="%s">%s</time></p>
    <h2 class="%s"><a href="%s">%s</a></h2>
    <p class="t-lede">%s</p>
  </div>
</article>""" % ("bl-new" if i == 0 else "bl-old", p.address, p.image(p.picture, "", size, i == 0), p.date.isoformat(), p.day,
                 "t-1" if i == 0 else "bl-name", p.address, headline(p.title) if i == 0 else inline(p.title), inline(p.summary)))
    main = """<div class="bl-list">
<header class="bl-head">
  <h1 class="bl-blog">%s</h1>
  <p><a href="/blog/feed.xml">Follow it in your news reader</a></p>
</header>
%s
</div>""" % (inline(NAME), "\n".join(rows))
    return page(header, footer, main, "Blog", ABOUT, "/blog/", posts[0].card(), posts[0].alts[posts[0].picture])


def feed(posts):
    items = []
    for p in posts[:20]:
        text = re.sub(r"<picture><source[^>]*>(<img[^>]*>)</picture>", r"\1", p.body())
        text = re.sub(r"</?button[^>]*>| class=\"[^\"]*\"| loading=\"lazy\" decoding=\"async\"| fetchpriority=\"high\"", "", text)
        text = re.sub(r'(href|src)="/', r'\1="%s/' % SITE, text)
        items.append("""<item>
<title>%s</title>
<link>%s</link>
<guid>%s</guid>
<pubDate>%s 00:00:00 -0500</pubDate>
<description>%s</description>
<content:encoded><![CDATA[%s]]></content:encoded>
</item>""" % (attribute(p.title), SITE + p.address, SITE + p.address, p.date.strftime("%a, %d %b %Y"), attribute(p.summary), text))
    return """<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>PadForge blog</title>
<link>%s/blog/</link>
<atom:link href="%s/blog/feed.xml" rel="self" type="application/rss+xml"/>
<description>%s</description>
<language>en-us</language>
%s
</channel>
</rss>
""" % (SITE, SITE, attribute(ABOUT), "\n".join(items))


def check(pages):
    """Every link into the site leads somewhere, and the text is clean."""
    for address, text in pages.items():
        for href in set(re.findall(r'(?:href|src|data-zoom)="(/[^"]*)"', text)):
            path, _, part = href.split("?")[0].partition("#")
            new = path + "index.html" if path.endswith("/") else path
            if new in pages:
                target = pages[new]
            else:
                file = ROOT + new
                if not os.path.isfile(file):
                    raise SystemExit("%s: %s leads nowhere" % (address, href))
                target = read(file) if part else ""
            if part and not re.search(r'\b(?:id|name)="%s"' % re.escape(part), target):
                raise SystemExit("%s: %s has no such place" % (address, href))
        bare = html.unescape(re.sub(r"<(script|style)\b.*?</\1>|<[^>]+>", " ", text, flags=re.S))
        odd = HIDDEN.search(text) or re.search(r"[\"'].{0,30}", bare if not address.endswith(".xml") else "")
        if odd:
            raise SystemExit("%s: %r" % (address, odd.group(0)))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--draft", metavar="folder")
    args = ap.parse_args()
    posts = sorted((Post(f) for f in glob.glob(os.path.join(POSTS, "*.md"))), key=lambda p: (p.date, p.name), reverse=True)
    for p in posts:
        if p.open and not args.draft:
            raise SystemExit("%s waits for the writer's words in %d places:\n  %s" % (p.name, len(p.open), "\n  ".join(p.open)))
    header, footer = shell(read(ROOT, "index.html"), '<a href="/blog/">Blog</a>', pictures=True)
    pages = {"/blog/index.html": list_page(posts, header, footer), "/blog/feed.xml": feed(posts)}
    for i, p in enumerate(posts):
        pages[p.address + "index.html"] = post_page(p, header, footer, posts[i + 1] if i + 1 < len(posts) else None, posts[i - 1] if i else None)
    check(pages)
    for address, text in pages.items():
        file = os.path.join(args.draft or ROOT, *address.strip("/").split("/"))
        os.makedirs(os.path.dirname(file), exist_ok=True)
        write(file, text)
    print("%d %s, %d words in the newest" % (len(posts), "post" if len(posts) == 1 else "posts", len(re.sub(r"\[\[.*?\]\]|!\[.*?\]\(.*?\)", "", posts[0].text).split())))


if __name__ == "__main__":
    main()
