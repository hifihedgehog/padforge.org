/* The press page: the versions of a film and the copy buttons. The header
   and the enlarged pictures come from assets/site.js. Without this file the
   films play and every download works. */
(function () {
    "use strict";

    function all(q, from) { return [].slice.call((from || document).querySelectorAll(q)); }

    /* ── Which version a player shows ─────────────────────────── */
    var season = document.documentElement.classList.contains("christmas");
    all(".pr-player").forEach(function (box) {
        var cuts = all("video", box), picks = all(".pr-pick button", box);
        function show(cut) {
            cuts.forEach(function (v) { if (v.dataset.cut !== cut) v.pause(); v.hidden = v.dataset.cut !== cut; });
            picks.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.cut === cut)); });
        }
        picks.forEach(function (b) { b.addEventListener("click", function () { show(b.dataset.cut); }); });
        if (season) show("christmas");
    });

    /* ── Copy a text ──────────────────────────────────────────── */
    var said = document.createElement("p");
    said.className = "vh";
    said.setAttribute("role", "status");
    document.body.appendChild(said);
    all("[data-copy]").forEach(function (b) {
        var words = b.textContent, back = 0;
        b.addEventListener("click", function () {
            var from = document.getElementById(b.dataset.copy), text = from.textContent.replace(/\s+/g, " ").trim();
            function done(answer) {
                b.textContent = answer;
                said.textContent = answer;
                clearTimeout(back);
                back = setTimeout(function () { b.textContent = words; said.textContent = ""; }, 2500);
            }
            function pick() {
                var r = document.createRange(), s = getSelection();
                r.selectNodeContents(from);
                s.removeAllRanges();
                s.addRange(r);
                done("Selected");
            }
            if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { done("Copied"); }, pick);
            else pick();
        });
    });
})();
