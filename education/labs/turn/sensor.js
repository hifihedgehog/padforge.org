/* A real turning sensor: a phone, or a PlayStation controller through its raw report. It gives one number, how fast the
   thing turns about the vertical, in degrees per second. A turn to the left counts as plus.

     const sensor = new Sensor(controls);
     const trouble = await sensor.phone();              // inside a tap. "" when it works, otherwise a sentence that says why not
     const trouble = await sensor.controller();         // inside a click. The browser shows its own list
     sensor.on((time, rate) => ...);                    // milliseconds, degrees per second
     sensor.onChange = () => ...;                       // connected, unplugged or stopped

   The vertical comes from gravity. A controller lies on its grips and leans a little, and a sensor that leans by 15 degrees
   would read 3 percent too little of a turn on the table. */

import { canPhone } from "../lib/motion.js";
import { Wire, canWire } from "../lib/wire.js";
export { canPhone, canWire };

const wait = (hear, ms = 1500) => new Promise(done => { let off = null; const end = ok => { clearTimeout(t); off?.(); done(ok); }, t = setTimeout(() => end(false), ms); off = hear(() => end(true)); });

export class Sensor {
    #hear = new Set(); #off = null; #up = null; #last = 0; #count = [];
    constructor(controls) { this.controls = controls; this.kind = "screen"; this.name = ""; this.onChange = null; }

    on(fn) { this.#hear.add(fn); return () => this.#hear.delete(fn); }
    get real() { return this.kind !== "screen"; }
    /* Readings in the last second, as they really came. */
    get speed() { return this.#count.length; }

    /* a: which way is up, in g. w: the three rates. Both along x to the right, y out of the front, z toward the player. */
    #give(a, w, time) {
        const g = Math.hypot(...a), k = this.#up ? Math.min(1, Math.max(0, time - this.#last) / 500) : 1; this.#last = time;
        if (g > 0.3) this.#up = a.map((v, i) => { const u = this.#up?.[i] ?? 0; return u + (v / g - u) * k; });
        const u = this.#up; if (!u) return; const long = Math.hypot(...u) || 1, sign = u[1] < 0 ? -1 : 1;       // an iPhone counts gravity the other way around. The front lies up
        this.#count.push(time); while (this.#count[0] <= time - 1000) this.#count.shift();
        const rate = sign * (w[0] * u[0] + w[1] * u[1] + w[2] * u[2]) / long; for (const fn of this.#hear) fn(time, rate);
    }

    #start(kind, name, off) { this.stop(true); this.kind = kind; this.name = name; this.#off = off; this.onChange?.(); return ""; }

    /* An iPhone asks the person first. alpha, beta and gamma are the rates about x, y and z of the phone, z out of its screen. */
    async phone() {
        const E = window.DeviceMotionEvent; try { if (!E || E.requestPermission && await E.requestPermission() !== "granted") return "The browser keeps the motion sensor to itself. Allow it, then try again."; } catch { return "The browser keeps the motion sensor to itself. Allow it, then try again."; }
        const hear = fn => { const f = e => { const r = e.rotationRate; if (Number.isFinite(r?.gamma) && Number.isFinite(e.accelerationIncludingGravity?.x)) fn(e, r); }; addEventListener("devicemotion", f); return () => removeEventListener("devicemotion", f); };
        if (!await wait(hear)) return "No numbers came from a turning sensor.";
        return this.#start("phone", "This phone", hear((e, r) => { const a = e.accelerationIncludingGravity; this.#give([a.x / 9.80665, a.z / 9.80665, -a.y / 9.80665], [r.alpha || 0, r.gamma, -(r.beta || 0)], e.timeStamp || performance.now()); }));
    }

    async controller() {
        const wire = this.wire ||= new Wire(this.controls, { practice: false });
        try { if (!await wire.connect()) return "No controller was picked."; } catch { return "The browser or the school does not let this page read a controller."; }
        if (!await wait(fn => wire.on("report", () => { if (wire.motion()) fn(); }))) { wire.stop(); return "This controller sends no motion. An Xbox controller has no motion sensor, a PlayStation controller has one."; }
        const off = wire.on("report", r => { const m = wire.motion(); if (m) this.#give([m.ax, m.ay, m.az], [m.gx, m.gy, m.gz], r.time); }), gone = wire.on("source", () => { if (!wire.real) this.stop(); });
        return this.#start("controller", wire.name, () => { off(); gone(); if (wire.real) wire.stop(); });
    }

    stop(quiet = false) { const off = this.#off; this.#off = null; this.kind = "screen"; this.name = ""; this.#up = null; this.#count = []; off?.(); if (!quiet) this.onChange?.(); }
}
