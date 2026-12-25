"""Where the repositories stand that the generators read.

Each one is looked for beside this repository and then in the user's own
GitHub folder. PADFORGE_REPO names another checkout of PadForge, and
PADFORGE_SOURCES another folder that holds the others.
"""
import os

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOTS = [p for p in (os.environ.get("PADFORGE_SOURCES"), os.path.dirname(SITE),
                     os.path.join(os.path.expanduser("~"), "OneDrive", "Documents", "GitHub")) if p]


def repo(name):
    own = os.environ.get("PADFORGE_REPO") if name == "PadForge" else None
    for p in [own] + [os.path.join(r, name) for r in ROOTS]:
        if p and os.path.isdir(p):
            return os.path.abspath(p)
    raise SystemExit("no checkout of %s beside this repository. Set PADFORGE_SOURCES to the folder that has it" % name)
