/* PadForge site: the page of PadForge Embedded. The row of controllers that
   passes the line, the clips on the phones and the season. */
(function () {
    "use strict";

    var PF = window.PF, clamp = PF.clamp;
    function $(id) { return document.getElementById(id); }

    PF.loop($("ehArt"), { small: [1280, 1500] });
    PF.all("[data-clip]").forEach(function (el) { PF.loop(el, { name: el.getAttribute("data-clip"), from: +el.getAttribute("data-from") }); });

    /* ── In and out ─────────────────────────────────────────────── */
    var stage = $("ioStage"), rows = PF.all(".io-row", stage), picks = PF.all("#ioPicks input"), found = "xbox-carbon";
    function finds(name) {
        PF.all("source, img", $("ioOut")).forEach(function (el) {
            ["srcset", "src"].forEach(function (k) {
                if (el.hasAttribute(k)) el.setAttribute(k, el.getAttribute(k).split("/" + found).join("/" + name));
            });
        });
        found = name;
    }
    picks.forEach(function (p) {
        p.addEventListener("change", function () { finds(p.value); });
        if (p.checked && p.value !== found) finds(p.value);
    });

    /* The row moves from left to right while it passes the window. In the
       middle of the way, and wherever nobody scrolls past it, one controller
       stands on the line. */
    var near = false, frame = 0;
    function place() {
        frame = 0;
        var r = stage.getBoundingClientRect(), k = clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1);
        var w = rows[0].firstElementChild.offsetWidth, x = -(((rows[0].children.length - 1) / 2 + (0.5 - k) * 3.6) * 1.12 + 0.5) * w;
        rows.forEach(function (row) { row.style.transform = near ? "translate3d(" + x.toFixed(1) + "px,0,0)" : ""; });
    }
    function wake() { if (near && !frame) frame = requestAnimationFrame(place); }
    if (PF.moves) {
        new IntersectionObserver(function (es) {
            near = es[es.length - 1].isIntersecting;
            stage.classList.toggle("near", near);
            place();
        }, { rootMargin: "20% 0px" }).observe(stage);
        addEventListener("scroll", wake, { passive: true });
        addEventListener("resize", wake);
    }

    /* ── Christmas ─────────────────────────────────────────────── */
    PF.christmas();
    PF.warm();
})();
