#!/usr/bin/env python3
"""Make the site's picture and film files from one master each.

    python tools/build_media.py --src <masters> [--fallback <masters>] [--only hero,seam] [--force]
    python tools/build_media.py --shots

A master is one PNG or JPEG per picture, in the folder layout of PICTURES
below: <masters>/hero/seam.png, <masters>/seam/xbox.png and so on. Each one
becomes AVIF files in the widths its place on the page needs and one JPEG
(WebP where the picture has a transparent ground) for a browser without AVIF.
A master that is missing in --src is taken from --fallback. A file is made
again only when its master is newer, so running this after every new render
costs seconds.

--shots makes the smaller AVIF files of the screenshots the pages show. The
2560 px JPEG in assets/ stays what the lightbox opens and what an old browser
gets. Run it after every capture pass.

A loop is hero/seam-loop.mp4 or a folder hero/seam-loop/ with numbered PNG
frames (30 a second). --loops makes the small files the pages play.

The renders stand on the page's own ground, #0a0e15, and nobody should see
where a picture ends. Eight bits cannot hold that color in a picture or a
film, so both are written with ten. The files say that they are sRGB, which
the renders are: a film marked BT.709 comes out at #03060d in Edge. The
nudges to the color channels put the ground in the middle of the step that
browsers round to. A render also has a haze one level above the ground, which
would end in a faint line near its border, so everything brighter than the
ground loses one level.
"""
import argparse, glob, json, os, shutil, subprocess, sys

from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ASSETS = os.path.join(ROOT, "assets")

# picture: (widths, width of the fallback file, AVIF quality)
PICTURES = {
    "hero/seam":           ((3200, 2200, 1400, 900), 1400, 62),
    "seam/dualsense":      ((2400, 1500, 900), 1500, 62),
    "seam/xbox":           ((2400, 1500, 900), 1500, 62),
    "seam/dualshock4":     ((2400, 1500, 900), 1500, 62),
    "seam/switch2pro":     ((2400, 1500, 900), 1500, 62),
    "seam/steamcontroller":((2400, 1500, 900), 1500, 62),
    "seam/xbox360":        ((2400, 1500, 900), 1500, 62),
    "embedded/cable-off":  ((2880, 1800, 1000), 1800, 62),
    "embedded/cable-on":   ((2880, 1800, 1000), 1800, 62),
    "embedded/hero":       ((3200, 2200, 1400, 900), 1400, 62),
    "embedded/step-1":     ((1400, 700), 1400, 62),
    "embedded/step-3":     ((1400, 700), 1400, 62),
    "embedded/tv":         ((2880, 1800, 1000), 1800, 62),
    "embedded/page-phone": ((1000, 600), 860, 62),
    "embedded/page-mappings": ((2560, 1600, 1000), 2560, 62),
    "embedded/page-start": ((1000, 600), 860, 62),
    "embedded/boards":     ((2400, 1500, 900), 1500, 62),
    "chapters/feel":       ((1600, 900), 1600, 62),
    "chapters/aim":        ((1600, 900), 1600, 62),
    "chapters/light":      ((2560, 1600, 900), 1600, 62),
    "play/game":           ((1600, 960, 480), 960, 60),
    "play/game-pad":       ((1600, 960, 480), 960, 60),
    "play/web-pad":        ((1600, 1200, 800), 2402, 66),
    "play/page-open":      ((824, 520), 824, 62),
    "play/page-pressed":   ((824, 520), 824, 62),
    "play/page-up":        ((824, 520), 824, 62),
    "play/pad-side":       ((2400, 1500, 900), 1500, 62),
}
WALL = ((640, 420), 640, 58)
# The pictures of the blog's posts: <masters>/blog/<post>/*.
BLOG = ((1920, 900), 1400, 58)

# The screenshots the pages show, by the name of their JPEG in assets/.
SHOT_WIDTHS = (1920, 1280, 800)


def newer(src, dst):
    return not os.path.exists(dst) or os.path.getmtime(src) > os.path.getmtime(dst)


def master(name, args):
    for base in (args.src, args.fallback):
        if not base:
            continue
        for ext in (".png", ".jpg", ".jpeg", ".webp"):
            p = os.path.join(base, *name.split("/")) + ext
            if os.path.exists(p):
                return p
    return None


FFMPEG = shutil.which("ffmpeg") or "ffmpeg"
GROUND = (10, 14, 21)
CLEAR = [v - (v > g) for g in GROUND for v in range(256)]
SRGB = "setparams=color_primaries=bt709:color_trc=iec61966-2-1:colorspace=bt709:range="


def put(im, dst, quality, alpha):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if dst.endswith(".avif") and alpha:
        im.save(dst, quality=quality, subsampling="4:4:4", speed=4)
    elif dst.endswith(".avif"):
        im = im.convert("RGB")
        chain = "zscale=matrixin=gbr:rangein=full:matrix=709:range=full,format=yuv444p10le,lutyuv=y=val:u=val+1:v=val+1," + SRGB + "pc"
        subprocess.run([FFMPEG, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "%dx%d" % im.size, "-i", "-",
                        "-vf", chain, "-frames:v", "1", "-c:v", "libaom-av1", "-still-picture", "1", "-b:v", "0",
                        "-crf", str(round((100 - quality) * 0.63)), "-cpu-used", "4", "-row-mt", "1", "-tiles", "2x1", dst],
                       input=im.tobytes(), check=True)
    elif dst.endswith(".webp"):
        im.save(dst, quality=84, method=6)
    else:
        im.convert("RGB").save(dst, quality=86, optimize=True, progressive=True, subsampling=0)


def picture(name, widths, fallback, quality, args, meta):
    src = master(name, args)
    if not src:
        print("  no master:", name)
        return
    base = os.path.join(ASSETS, *name.split("/"))
    im = Image.open(src)
    alpha = im.mode in ("RGBA", "LA") and im.getchannel("A").getextrema()[0] < 255
    w0, h0 = im.size
    kind = ".webp" if alpha else ".jpg"
    # One file per width, and never a picture larger than its master.
    ws = sorted({min(w, w0) for w in widths}, reverse=True)
    todo = [("%s-%d.avif" % (base, w), w) for w in ws] + [(base + kind, min(fallback, w0))]
    if not args.force and not any(newer(src, d) for d, _ in todo):
        meta[name] = {"w": w0, "h": h0, "widths": ws}
        return
    im = im.convert("RGBA") if alpha else im.convert("RGB").point(CLEAR)
    total = 0
    for dst, w in todo:
        r = im if w == w0 else im.resize((w, round(h0 * w / w0)), Image.LANCZOS)
        put(r, dst, quality, alpha)
        total += os.path.getsize(dst)
    meta[name] = {"w": w0, "h": h0, "widths": ws}
    print("  %-26s %dx%d  %s  %.0f KB" % (name, w0, h0, ",".join(map(str, ws)), total / 1024))


def shots(args):
    names = set()
    for page in ("index.html", os.path.join("embedded", "index.html")):
        p = os.path.join(ROOT, page)
        if os.path.exists(p):
            import re
            text = open(p, encoding="utf-8").read()
            names |= set(re.findall(r"/assets/shots/([a-z0-9-]+?)-\d+\.avif", text))
    for n in sorted(names):
        src = os.path.join(ASSETS, "screenshot-%s.jpg" % n)
        if not os.path.exists(src):
            src = master("embedded/shots/" + n, args) or ""
        if not src:
            print("  no screenshot:", n)
            continue
        im = None
        for w in SHOT_WIDTHS:
            dst = os.path.join(ASSETS, "shots", "%s-%d.avif" % (n, w))
            if not args.force and not newer(src, dst):
                continue
            im = im or Image.open(src).convert("RGB")
            ww = min(w, im.width)
            put(im.resize((ww, round(im.height * ww / im.width)), Image.LANCZOS), dst, 62, False)
            print("  shots/%s-%d.avif  %.0f KB" % (n, w, os.path.getsize(dst) / 1024))


def icons():
    src = os.path.join(ASSETS, "icon.png")
    im = Image.open(src).convert("RGBA")
    side = max(im.size)
    sq = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    sq.paste(im, ((side - im.width) // 2, (side - im.height) // 2), im)
    for px in (64, 128, 192):
        dst = os.path.join(ASSETS, "icon-%d.png" % px)
        if newer(src, dst):
            sq.resize((px, px), Image.LANCZOS).save(dst, optimize=True)
            print("  icon-%d.png  %.1f KB" % (px, os.path.getsize(dst) / 1024))
    dst = os.path.join(ASSETS, "apple-touch-icon.png")
    if newer(src, dst):
        bg = Image.new("RGB", (180, 180), (10, 14, 21))
        i = sq.resize((140, 140), Image.LANCZOS)
        bg.paste(i, (20, 20), i)
        bg.save(dst, optimize=True)
        print("  apple-touch-icon.png  %.1f KB" % (os.path.getsize(dst) / 1024))


def loop(name, sizes, args):
    """<name>.mp4 or a folder of frames becomes an AV1, an HEVC and an H.264 file.
    AV1 is the smallest. Safari plays HEVC on every iPhone and Mac."""
    src, clear, matrix, nudge, tune = None, "", "", "", "tune=0"
    for base in (args.src, args.fallback):
        if not base:
            continue
        films = [os.path.join(base, n + ".mp4") for n in STACKS.get(name, (name,))]
        if all(map(os.path.exists, films)):
            src = src or [x for p in films for x in ("-i", p)]
        frames = sorted(glob.glob(os.path.join(base, *name.split("/"), "*.png")))
        if frames and not src:
            lst = os.path.join(base, *name.split("/"), "frames.txt")
            with open(lst, "w", encoding="utf-8") as f:
                for p in frames:
                    f.write("file '%s'\nduration %.8f\n" % (os.path.basename(p), 1 / 30))
            src = ["-f", "concat", "-safe", "0", "-r", "30", "-i", lst]
            clear = "lutrgb=" + ":".join("%s='val-gt(val,%d)'" % x for x in zip("rgb", GROUND)) + ","
            matrix = ":out_color_matrix=bt709:out_range=tv"
            nudge = ",lutyuv=y=val:u=val+2:v=val+2"
            # Without this a thin spark over the dark ground loses its color.
            tune += ":enable-variance-boost=1:variance-boost-strength=2"
    if not src:
        print("  no loop:", name)
        return
    base = os.path.join(ASSETS, *name.split("/"))
    os.makedirs(os.path.dirname(base), exist_ok=True)
    for w, crf1, crf5, crf4 in sizes:
        tail = "" if w == sizes[0][0] else "-%d" % w
        size = clear + "scale=%d:-2:flags=lanczos%s,format=" % (w, matrix)
        run = [FFMPEG, "-y", "-v", "error"] + src + ["-an", "-vf"]
        if name in STACKS:
            h = w * 9 // 16
            low = -(-h // 32) * 32
            one = "scale=%d:%d:flags=lanczos,pad=%d:%d,fillborders=bottom=%d:mode=smear" % (w, h, w, low, low - h)
            size = "[0:v]" + one + "[a];[1:v]" + one + "[b];[a][b]vstack,format="
            run[-1] = "-filter_complex"
        ten, eight = [size + "yuv420p10le" + nudge + "," + SRGB + "tv"], [size + "yuv420p," + SRGB + "tv"]
        subprocess.run(run + ten + ["-c:v", "libsvtav1", "-preset", "4", "-crf", str(crf1), "-g", "300", "-svtav1-params", tune,
                                    base + tail + ".webm"], check=True, env=dict(os.environ, SVT_LOG="1"))
        subprocess.run(run + ten + ["-c:v", "libx265", "-preset", "slow", "-crf", str(crf5), "-x265-params", "log-level=none",
                                    "-tag:v", "hvc1", "-movflags", "+faststart", base + tail + "-hevc.mp4"], check=True)
        subprocess.run(run + eight + ["-c:v", "libx264", "-preset", "slow", "-crf", str(crf4), "-profile:v", "high",
                                      "-movflags", "+faststart", base + tail + ".mp4"], check=True)
        print("  %s%s  %s" % (name, tail, "  ".join("%s %.0f KB" % (k, os.path.getsize(base + tail + k) / 1024)
                                                    for k in (".webm", "-hevc.mp4", ".mp4"))))


# loop: (width, AV1, HEVC and H.264 quality), the largest first
LOOPS = {
    "hero/seam-loop":     ((2560, 35, 24, 21), (1280, 34, 24, 21)),
    "embedded/hero-loop": ((2560, 35, 24, 21), (1280, 34, 24, 21)),
    "play/race-loop":     ((960, 49, 32, 29), (640, 48, 31, 28)),
    "embedded/page-phone-loop": ((860, 38, 27, 24),),
    "embedded/page-start-loop": ((860, 38, 27, 24),),
}
# Two cuts of one scene in one film, one above the other, so that both show the
# same moment and a phone has one film to decode. Each has a strip of its last
# line below it up to a height that 32 divides, so that the blocks of the one
# never reach into the other.
STACKS = {"play/race-loop": ("game", "game-pad")}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src")
    ap.add_argument("--fallback")
    ap.add_argument("--only", default="")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--shots", action="store_true")
    ap.add_argument("--loops", action="store_true")
    args = ap.parse_args()
    only = [s for s in args.only.split(",") if s]
    want = lambda n: not only or any(n.startswith(o) for o in only)
    if args.shots:
        shots(args)
        return
    if args.loops:
        for n, s in LOOPS.items():
            if want(n):
                loop(n, s, args)
        return
    icons()
    meta = {}
    for n, (ws, fb, q) in PICTURES.items():
        if want(n):
            picture(n, ws, fb, q, args, meta)
    names = set()
    for base in (args.src, args.fallback):
        if base:
            names |= {os.path.splitext(os.path.basename(p))[0] for p in glob.glob(os.path.join(base, "wall", "*.png"))}
    for n in sorted(names):
        if want("wall/" + n):
            picture("wall/" + n, WALL[0], WALL[1], WALL[2], args, meta)
    names = {os.path.splitext(os.path.relpath(p, base))[0].replace(os.sep, "/").lower()
             for base in (args.src, args.fallback) if base for p in glob.glob(os.path.join(base, "blog", "*", "*.*"))}
    for n in sorted(names):
        if want(n):
            picture(n, BLOG[0], BLOG[1], BLOG[2], args, meta)


if __name__ == "__main__":
    main()
