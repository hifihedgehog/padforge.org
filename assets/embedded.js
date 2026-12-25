/* PadForge site: the page of PadForge Embedded. The row of controllers that
   passes the line, the clips on the phones and the season. */
(function () {
    "use strict";

    var PF = window.PF, clamp = PF.clamp;
    function $(id) { return document.getElementById(id); }

    PF.loop($("ehArt"), { small: [1280, 1500] });
    PF.all("[data-clip]").forEach(function (el) { PF.loop(el, { name: el.getAttribute("data-clip"), from: +el.getAttribute("data-from") }); });

    /* ── In and out ───────────────────────────────────────────────
       Both rows hold the same places. Left of the line the reader's own
       controllers show, right of it the one the PC finds. */
    var IN = ["steamdeck", "xbox-electricvolt", "ds4-black", "xbox360", "dualsense-cosmicred", "steamcontroller2026", "ds3", "dualsense-cobalt", "switch2pro"];
    var stage = $("ioStage"), rows = [$("ioIn"), $("ioOut")], picks = PF.all("#ioPicks input");

    function pad(name, soon) {
        var p = document.createElement("picture"), at = "/assets/wall/" + name;
        p.innerHTML = '<source type="image/avif" srcset="' + at + '-420.avif 420w, ' + at + '-640.avif 640w" sizes="(max-width: 900px) 260px, 430px">' +
                      '<img src="' + at + '.webp" width="640" height="427" alt="" decoding="async"' + (soon ? "" : ' loading="lazy"') + ">";
        return p;
    }
    IN.forEach(function (n) { rows[0].appendChild(pad(n)); });
    function finds(name) { rows[1].replaceChildren.apply(rows[1], IN.map(function () { return pad(name); })); }
    picks.forEach(function (p) { p.addEventListener("change", function () { finds(p.value); }); });
    finds(picks.filter(function (p) { return p.checked; })[0].value);

    /* The row moves from left to right with the scroll. In the middle of the
       way, and with reduced motion always, one controller stands on the line. */
    var near = false, frame = 0;
    function place() {
        frame = 0;
        var r = stage.getBoundingClientRect(), k = clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1);
        var first = rows[0].firstElementChild, step = first.offsetWidth * 1.12;
        var at = (IN.length - 1) / 2 + (PF.moves ? (0.5 - k) * 3.6 : 0);
        rows.forEach(function (row) { row.style.transform = "translate3d(" + -(at * step + first.offsetWidth / 2).toFixed(1) + "px,0,0)"; });
    }
    function wake() { if (near && !frame) frame = requestAnimationFrame(place); }
    new IntersectionObserver(function (es) { near = es[es.length - 1].isIntersecting; wake(); }, { rootMargin: "20% 0px" }).observe(stage);
    addEventListener("scroll", wake, { passive: true });
    addEventListener("resize", place);
    place();

    /* ── Christmas ─────────────────────────────────────────────── */
    PF.christmas();
    PF.warm();
})();
