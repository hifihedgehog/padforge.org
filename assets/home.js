/* PadForge site: the home page. The opening shot, the four screens, the
   line between two controllers, the device search and the wall. */
(function () {
    "use strict";

    var PF = window.PF, all = PF.all, clamp = PF.clamp;
    function $(id) { return document.getElementById(id); }

    /* Calls back when the element comes near the window and when it leaves. */
    function watch(el, margin, fn) {
        new IntersectionObserver(function (es) { fn(es[es.length - 1].isIntersecting); }, { rootMargin: margin }).observe(el);
    }
    function saving() { return !!(navigator.connection && navigator.connection.saveData); }

    /* ── The opening shot ─────────────────────────────────────────
       The hero's loop plays over its still picture while the page rests at
       the top. The first scroll lets the picture take over again, since the
       two halves are cut from it. */
    var film = document.querySelector(".film"), art = $("heroArt"), loop = null, atRest = true;
    var hero = film.querySelector(".hero"), play = film.querySelector(".play");
    function heroLoop() {
        var name = art.getAttribute("data-loop");
        if (!name || !PF.moves || saving()) return;
        loop = document.createElement("video");
        loop.muted = loop.loop = loop.playsInline = true;
        loop.setAttribute("aria-hidden", "true");
        loop.tabIndex = -1;
        var small = innerWidth * Math.min(2, devicePixelRatio || 1) < 1500 ? "-1280" : "";
        [["webm", 'video/webm; codecs="av01.0.08M.08"'], ["mp4", "video/mp4"]].forEach(function (k) {
            var s = document.createElement("source");
            s.src = name + small + "." + k[0];
            s.type = k[1];
            loop.appendChild(s);
        });
        loop.addEventListener("playing", function () { loop.classList.toggle("on", atRest); });
        art.appendChild(loop);
        rest(atRest);
    }
    function rest(on) {
        atRest = on;
        if (!loop) return;
        if (on && !document.hidden) { loop.currentTime = 0; var p = loop.play(); if (p && p.catch) p.catch(function () {}); }
        else { loop.classList.remove("on"); setTimeout(function () { if (!atRest) loop.pause(); }, 600); }
    }
    PF.scene(film, function (now, at) {
        hero.classList.toggle("film-off", now.part >= 1);
        play.classList.toggle("film-off", now.part <= 0);
        var still = at < 0.012;
        if (still !== atRest) rest(still);
        /* Nothing in the hidden half of the shot takes the keyboard. */
        hero.querySelector(".film-copy").inert = now.copy > 0.6;
        play.querySelector(".film-copy").inert = now.say < 0.4;
    });
    if (document.readyState === "complete") heroLoop(); else addEventListener("load", heroLoop);
    document.addEventListener("visibilitychange", function () { if (loop) rest(atRest); });

    /* ── The four screens ─────────────────────────────────────────
       One video plays, and the other screens copy its picture, so all four
       show the same moment. Without a video each one keeps the picture. */
    var stageArt = film.querySelector(".play-art"), shots = all(".screen img", stageArt).filter(function (i) { return !i.closest(".ask"); });
    var game = null, gameName = stageArt.getAttribute("data-loop"), shown = false;
    function screens(on) {
        shown = on;
        stageArt.classList.toggle("live", on);
        if (!game) {
            if (!on || !gameName || !PF.moves || saving()) return;
            game = document.createElement("video");
            game.muted = game.loop = game.playsInline = true;
            game.preload = "auto";
            [["webm", 'video/webm; codecs="av01.0.05M.08"'], ["mp4", "video/mp4"]].forEach(function (k) {
                var s = document.createElement("source");
                s.src = gameName + "." + k[0];
                s.type = k[1];
                game.appendChild(s);
            });
            var pens = shots.map(function (img) {
                var c = document.createElement("canvas");
                c.width = img.closest(".phone") ? 960 : 640;
                c.height = c.width * 9 / 16;
                c.hidden = true;
                img.after(c);
                return c.getContext("2d", { alpha: false });
            });
            var paint = function () {
                pens.forEach(function (p) { p.drawImage(game, 0, 0, p.canvas.width, p.canvas.height); p.canvas.hidden = false; });
                if (shown) next();
            };
            var next = function () {
                if (game.requestVideoFrameCallback) game.requestVideoFrameCallback(paint); else requestAnimationFrame(paint);
            };
            game.addEventListener("playing", next);
        }
        if (on) { var p = game.play(); if (p && p.catch) p.catch(function () {}); } else game.pause();
    }
    watch(film, "0px", screens);

    /* ── The line between two controllers ─────────────────────── */
    var swap = $("swap"), stage = $("swapStage"), range = $("swapRange"), sparks = $("swapSparks"), touched = false;
    var name = $("swapName"), note = $("swapNote"), picks = all("#swapPicks input");

    function put(x, byHand) {
        x = clamp(x, 0, 100);
        var was = parseFloat(swap.style.getPropertyValue("--x") || 50);
        swap.style.setProperty("--x", x.toFixed(2));
        range.value = Math.round(x);
        range.setAttribute("aria-valuetext", Math.round(x) + " percent DualSense, " + Math.round(100 - x) + " percent " + picked().parentNode.textContent.trim());
        if (byHand) spray(Math.abs(x - was));
    }
    function picked() { return picks.filter(function (p) { return p.checked; })[0]; }
    function choose(input) {
        input.checked = true;
        name.textContent = input.getAttribute("data-name");
        all("picture", $("swapUnder")).forEach(function (p) { p.classList.toggle("on", p.getAttribute("data-pad") === input.value); });
        put(parseFloat(range.value));
    }
    picks.forEach(function (p) { p.addEventListener("change", function () { choose(p); }); });
    range.addEventListener("input", function () { touched = true; put(+range.value, true); });

    function toX(e) { var r = stage.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 100; }
    stage.addEventListener("pointerdown", function (e) {
        if (e.button) return;
        touched = true;
        stage.classList.add("held");
        stage.setPointerCapture(e.pointerId);
        glide(toX(e), 180);
    });
    stage.addEventListener("pointermove", function (e) {
        if (!stage.classList.contains("held")) return;
        gliding = 0;
        put(toX(e), true);
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (k) {
        stage.addEventListener(k, function () { stage.classList.remove("held"); });
    });

    /* A move of the line that nobody's hand makes. */
    var gliding = 0;
    function glide(to, ms) {
        var from = parseFloat(swap.style.getPropertyValue("--x") || 50), mine = ++glide.n, start = 0;
        gliding = mine;
        if (!PF.moves) { put(to); return; }
        requestAnimationFrame(function step(t) {
            if (gliding !== mine) return;
            start = start || t;
            var k = Math.min(1, (t - start) / ms);
            put(from + (to - from) * (1 - Math.pow(1 - k, 4)), true);
            if (k < 1) requestAnimationFrame(step);
        });
    }
    glide.n = 0;

    /* Sparks fly where the line moves, in proportion to its speed. */
    var bits = [], pen = sparks.getContext("2d"), burning = 0, clock = 0;
    function spray(speed) {
        if (!PF.moves || speed < 0.05) return;
        var n = Math.min(5, speed * 1.6), w = stage.clientWidth, h = stage.clientHeight, x = parseFloat(swap.style.getPropertyValue("--x")) / 100 * w;
        for (n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); n > 0 && bits.length < 90; n--) {
            bits.push({ x: x, y: h * (0.24 + Math.random() * 0.5), vx: (Math.random() - 0.5) * 420, vy: -60 - Math.random() * 260, life: 0, full: 0.45 + Math.random() * 0.8, r: 0.7 + Math.random() * 1.5 });
        }
        if (!burning) { clock = 0; burning = requestAnimationFrame(burn); }
    }
    function burn(t) {
        var scale = Math.min(2, devicePixelRatio || 1), w = stage.clientWidth, h = stage.clientHeight;
        if (sparks.width !== Math.round(w * scale)) { sparks.width = Math.round(w * scale); sparks.height = Math.round(h * scale); }
        var dt = clock ? Math.min(0.04, (t - clock) / 1000) : 0.016;
        clock = t;
        pen.setTransform(scale, 0, 0, scale, 0, 0);
        pen.clearRect(0, 0, w, h);
        pen.globalCompositeOperation = "lighter";
        pen.lineCap = "round";
        bits = bits.filter(function (b) {
            b.life += dt;
            b.vy += 720 * dt;
            b.vx *= 1 - 1.2 * dt;
            var px = b.x, py = b.y;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            var k = 1 - b.life / b.full;
            if (k <= 0) return false;
            pen.strokeStyle = "rgba(255," + Math.round(120 + 120 * k) + "," + Math.round(44 + 150 * k * k) + "," + Math.min(1, k * 1.6) + ")";
            pen.lineWidth = b.r;
            pen.beginPath();
            pen.moveTo(px - b.vx * 0.012, py - b.vy * 0.012);
            pen.lineTo(b.x, b.y);
            pen.stroke();
            return true;
        });
        if (bits.length) burning = requestAnimationFrame(burn);
        else { burning = 0; pen.clearRect(0, 0, w, h); }
    }

    /* The first time it is seen, the line comes in from the right. */
    var seen = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        seen.disconnect();
        if (touched || !PF.moves) return;
        put(94);
        glide(50, 1700);
    }, { threshold: 0.55 });
    seen.observe(stage);

    /* ── The controller in the reader's own hands ─────────────────
       A browser shows a page a controller once a button on it is pressed.
       Its left stick then moves the line and a bumper changes the pad. */
    var held = null, stickFrame = 0, stageNear = false, wasPressed = 0;
    function plain(id) { return id.replace(/\s*\((?:standard gamepad\s*)?vendor:.*$/i, "").replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, "").replace(/\s*\(xinput.*$/i, "").trim(); }
    function readPad() {
        var p = navigator.getGamepads && navigator.getGamepads()[held];
        if (!p || !stageNear) { stickFrame = 0; return; }
        var v = p.axes[0] || 0, step = p.buttons[5] && p.buttons[5].pressed ? 1 : p.buttons[4] && p.buttons[4].pressed ? -1 : 0;
        if (Math.abs(v) > 0.12) {
            touched = true;
            gliding = 0;
            put(parseFloat(swap.style.getPropertyValue("--x") || 50) + (v - 0.12 * Math.sign(v)) * 1.9, true);
        }
        if (step && step !== wasPressed) choose(picks[(picks.indexOf(picked()) + step + picks.length) % picks.length]);
        wasPressed = step;
        stickFrame = requestAnimationFrame(readPad);
    }
    addEventListener("gamepadconnected", function (e) {
        held = e.gamepad.index;
        var called = plain(e.gamepad.id);
        note.textContent = "Your " + (called || "controller") + " works here. Its left stick moves the line, and the bumpers change the controller.";
        if (!stickFrame) readPad();
        if (called && !field.value) { field.value = called.replace(/ wireless controller| controller/i, ""); wantList(function () { find(); }); }
    });
    addEventListener("gamepaddisconnected", function (e) { if (e.gamepad.index === held) held = null; });
    watch(stage, "0px", function (on) { stageNear = on; if (on && held !== null && !stickFrame) readPad(); });

    /* ── PadForge Embedded ─────────────────────────────────────── */
    PF.scene(document.querySelector(".pi-track"));

    /* ── The wall ─────────────────────────────────────────────────
       Two rows that pass each other as the page scrolls. */
    var ROWS = [
        ["dualsense-white", "xbox-electricvolt", "switch2pro", "ds4-black", "steamcontroller2026", "dualsense-cosmicred", "xbox360", "dualsense-edge", "xbox-carbon", "ds3"],
        ["xbox-shockblue", "dualsense-midnight", "steamdeck", "xbox-robot", "ds4-magmared", "dualsense-novapink", "xbox-pulsered", "steamcontroller", "dualsense-cobalt", "xbox-deeppink"]
    ];
    var rows = [$("wallA"), $("wallB")];
    rows.forEach(function (row, i) {
        ROWS[i].forEach(function (n) {
            var p = document.createElement("picture"), at = "/assets/wall/" + n;
            p.innerHTML = '<source type="image/avif" srcset="' + at + '-420.avif 420w, ' + at + '-640.avif 640w" sizes="(max-width: 900px) 160px, 300px">' +
                          '<img src="' + at + '.webp" width="640" height="427" alt="" loading="lazy" decoding="async">';
            row.appendChild(p);
        });
    });
    var wallOn = false, wallFrame = 0;
    function slide() {
        wallFrame = 0;
        rows.forEach(function (row, i) {
            var r = row.parentNode.getBoundingClientRect(), k = clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1);
            var spare = Math.max(0, row.scrollWidth - r.width), way = PF.moves ? Math.min(spare, innerWidth * 0.42) : 0, from = (spare - way) / 2;
            row.style.transform = "translate3d(" + -(from + way * (i ? 1 - k : k)).toFixed(1) + "px,0,0)";
        });
    }
    function wallScroll() { if (wallOn && !wallFrame) wallFrame = requestAnimationFrame(slide); }
    watch($("devicecheck"), "20% 0px", function (on) { wallOn = on; wallScroll(); });
    addEventListener("scroll", wallScroll, { passive: true });
    addEventListener("resize", slide);
    slide();

    /* ── Device search ────────────────────────────────────────────
       The list loads when the field is used. The matcher is the one in
       tools/emit_search.py, which is where it is tested against real
       queries: a change here is made there too. */
    var field = $("dcq"), out = $("dcout"), waiting = null, timer = 0;

    function wantList(then) {
        if (window.PF_DEVICES) { then(); return; }
        if (waiting) { waiting.push(then); return; }
        waiting = [then];
        var s = document.createElement("script");
        s.src = "/assets/device-search.js?v=7";
        s.onload = function () { var w = waiting; waiting = null; w.forEach(function (f) { f(); }); };
        s.onerror = function () { waiting = null; };
        document.head.appendChild(s);
    }
    function norm(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
    function search(q, limit) {
        var list = window.PF_DEVICES || [], nq = norm(q);
        if (nq.length < 2) return [];
        var toks = nq.split(" "), hits = [], i, j;
        for (i = 0; i < list.length; i++) {
            var name = list[i][0], code = list[i][1], extra = list[i][2] || "";
            var hay = " " + norm(name + " " + extra) + " ", ok = true;
            for (j = 0; j < toks.length; j++) { if (hay.indexOf(toks[j]) < 0) { ok = false; break; } }
            if (!ok) continue;
            var rank;
            if (norm(name) === nq) rank = 0;
            else if (hay.indexOf(" " + nq) === 0) rank = 1;
            else if (hay.indexOf(" " + nq) >= 0) rank = 2;
            else {
                rank = 3;
                for (j = 0; j < toks.length; j++) { if (hay.indexOf(" " + toks[j]) < 0) { rank = 4; break; } }
            }
            hits.push([rank, name.length, name, code]);
        }
        hits.sort(function (a, b) {
            return a[0] - b[0] || a[1] - b[1] || a[2].toLowerCase().localeCompare(b[2].toLowerCase());
        });
        return hits.slice(0, limit || 14);
    }
    function add(to, tag, text) { var el = document.createElement(tag); el.textContent = text; to.appendChild(el); return el; }

    function find() {
        var q = field.value.trim(), cats = window.PF_CATS || {};
        out.textContent = "";
        out.className = "found";
        if (!window.PF_DEVICES || norm(q).length < 2) return;
        out.classList.add("on");
        var hits = search(q, 14);
        hits.forEach(function (h) {
            var c = cats[h[3]] || { t: "Supported", d: "" }, row = add(out, "div", "");
            row.className = "hit";
            add(row, "b", h[2]);
            add(row, "i", c.t);
            if (c.d) add(row, "span", c.d);
        });
        if (hits.length) return;
        var none = add(out, "div", "");
        none.className = "miss";
        add(none, "b", "Not on the list by name.");
        add(none, "p", "Plug it in anyway. PadForge reads a device it does not know as a generic controller, and every button and axis on it is yours to map.");
        /* New requests on GitHub are open again from January 18, 2027. */
        if (Date.now() >= Date.UTC(2027, 0, 18, 5)) {
            var a = add(none, "a", "Ask for " + (q.length > 32 ? q.slice(0, 32) + "…" : q));
            a.className = "btn btn-steel";
            a.href = "https://github.com/hifihedgehog/PadForge/issues/new?template=device_mapping.yml&device_name=" + encodeURIComponent(q);
        }
    }
    field.addEventListener("focus", function () { wantList(function () {}); });
    field.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(function () { wantList(find); }, 90); });
    field.addEventListener("search", function () { wantList(find); });
    if (field.value) wantList(find);

    /* ── Christmas ─────────────────────────────────────────────── */
    if (PF.season) {
        $("xmasLine").hidden = false;
        var s = document.createElement("script");
        s.src = "/assets/season.js?v=7";
        document.head.appendChild(s);
    }
})();
