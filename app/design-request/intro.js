// The logo intro of /design-request (update v8 file 02 §1-2), ported number for number from
// reference-implementation/design-request.js (T, LOGO, E, measure, render).
//
// ONE timeline driven by time: renderIntro(t) draws the whole scene for any t in seconds, so the
// intro can be played (a requestAnimationFrame loop in DesignRequest.js), skipped, frozen (?t=1.95
// in development) and scrubbed. It writes styles straight onto the elements (through React refs)
// and moves only transform, opacity, filter and the dot's width/height: no layout work per frame.
// The elements it touches never get a `style` prop from React, so React and this file never fight.
//
// `el` holds the elements: logo, sat, spark1, spark2, bit1, bit2, bit3 (the stage) and hi,
// nameEdge, nameSlot, namePlus, namePlusSvg (the "Halo, + Tambah Nama" row it hands over to).

export const T = { in0: 0.10, in1: 0.80, sat0: 0.55, orbit0: 0.70, orbit1: 1.95, sp1: 0.85, sp2: 0.95, spLen: 0.62,
                   tilt0: 1.35, tilt1: 1.95, burst: 1.95, collapse: 0.18, fly1: 3.05, settle1: 3.45, end: 3.60 };
export const LOGO = { w: 993, h: 209, ring: { cx: 136.5, cy: 103.5, a: 151, b: 37, rot: -26.2 * Math.PI / 180 } };
export const E = {
  outCubic: (x) => 1 - Math.pow(1 - x, 3),
  inCubic: (x) => x * x * x,
  inOutCubic: (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  outExpo: (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)),
  outQuart: (x) => 1 - Math.pow(1 - x, 4),
  outBack: (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  inOutSine: (x) => -(Math.cos(Math.PI * x) - 1) / 2,
};
function seg(t, a, b) { return t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a); }
function lerp(a, b, p) { return a + (b - a) * p; }

/** Geometry for the current window size (call again on resize / rotation while the intro runs). */
export function measure(el) {
  const vw = window.innerWidth, vh = window.innerHeight;
  const lw = Math.min(vw * 0.74, 440), lh = lw * LOGO.h / LOGO.w;
  const plus = el.namePlus.getBoundingClientRect();
  const G = { vw, vh, lw, lh, cx: vw / 2, cy: vh / 2 - 6, s: lw / LOGO.w, dot: Math.max(10, lw * 0.036),
              target: { x: plus.left + plus.width / 2, y: plus.top + plus.height / 2, d: plus.width } };
  el.logo.style.width = lw + "px";
  el.logo.style.height = lh + "px";
  return G;
}
function orbit(G, theta, tiltDeg) {                                  // point on the ring, in window coordinates
  const r = LOGO.ring, x = r.a * Math.cos(theta), y = r.b * Math.sin(theta);
  const px = (r.cx + x * Math.cos(r.rot) - y * Math.sin(r.rot)) * G.s - G.lw / 2;
  const py = (r.cy + x * Math.sin(r.rot) + y * Math.cos(r.rot)) * G.s - G.lh / 2;
  const a = tiltDeg * Math.PI / 180;
  return { x: G.cx + px * Math.cos(a) - py * Math.sin(a), y: G.cy + px * Math.sin(a) + py * Math.cos(a) };
}
function bezier(p0, p1, p2, p3, u) {
  const v = 1 - u;
  return { x: v * v * v * p0.x + 3 * v * v * u * p1.x + 3 * v * u * u * p2.x + u * u * u * p3.x,
           y: v * v * v * p0.y + 3 * v * v * u * p1.y + 3 * v * u * u * p2.y + u * u * u * p3.y };
}
function flight(G, t) {                                              // where the dot is after it leaves the ring
  const p0 = orbit(G, Math.PI, -4), p3 = G.target;
  const dist = Math.max(240, Math.hypot(p3.x - p0.x, p3.y - p0.y));
  const p1 = { x: p0.x - 0.50 * dist, y: p0.y - 0.95 * dist };      // leaves up and to the left (the ring's own direction)
  const p2 = { x: p3.x - 0.10 * dist, y: p3.y - 1.05 * dist };      // comes down onto the + from above
  return bezier(p0, p1, p2, p3, E.inOutCubic(seg(t, T.burst, T.fly1)));
}
function place(node, x, y, w, h, extra) { node.style.transform = "translate3d(" + (x - w / 2) + "px," + (y - h / 2) + "px,0) " + (extra || ""); }

/** Draws the whole intro for time t (seconds, 0 to T.end). */
export function renderIntro(t, G, el) {
  const logo = el.logo, sat = el.sat;
  // --- wordmark: enters, holds, tilts -4deg, collapses into the launch point
  const enter = E.outExpo(seg(t, T.in0, T.in1));
  const tilt = -4 * E.outQuart(seg(t, T.tilt0, T.tilt1));
  const col = E.inCubic(seg(t, T.burst, T.burst + T.collapse));
  const k = lerp(0.94, 1, enter) * lerp(1, 0.2, col);
  const launch = orbit(G, Math.PI, tilt);
  logo.style.opacity = String(Math.min(seg(t, T.in0, T.in0 + 0.45), 1 - col));
  logo.style.filter = enter < 1 ? "blur(" + (8 * (1 - enter)).toFixed(2) + "px)" : "none";
  const ox = col > 0 ? launch.x : G.cx, oy = col > 0 ? launch.y : G.cy;   // collapse towards the dot
  logo.style.transform = "translate(" + ox + "px," + oy + "px) scale(" + k + ") translate(" + (-ox) + "px," + (-oy) + "px) " +
    "translate(" + G.cx + "px," + G.cy + "px) rotate(" + tilt + "deg) translate(" + (-G.lw / 2) + "px," + (-G.lh / 2) + "px)";

  // --- sparkles: 0 -> 100% -> 0 with a 45deg turn, the second one 0.1s later
  [[el.spark1, T.sp1, 0.905, 0.02, 26], [el.spark2, T.sp2, 0.99, 0.52, 16]].forEach((sp) => {
    const p = seg(t, sp[1], sp[1] + T.spLen), sc = Math.sin(Math.PI * E.inOutSine(p));
    const x = G.cx - G.lw / 2 + sp[2] * G.lw + 14, y = G.cy - G.lh / 2 + sp[3] * G.lh - 12;
    sp[0].style.opacity = String(sc);
    place(sp[0], x, y, sp[4], sp[4], "rotate(" + (45 * p) + "deg) scale(" + sc + ")");
  });

  // --- satellite dot: rides the front of the ring (right tip -> bottom -> left tip), then flies
  let d = G.dot, pos, angle = 0, stretch = 1, glow = 0.55;
  if (t < T.burst) {
    const th = lerp(0.12 * Math.PI, Math.PI, Math.pow(seg(t, T.orbit0, T.orbit1), 1.7));   // slow start, slingshot at the end
    pos = orbit(G, th, tilt);
    d = G.dot * E.outBack(seg(t, T.sat0, T.sat0 + 0.35)) * lerp(1, 1.18, seg(t, T.tilt0, T.tilt1));
    sat.style.opacity = String(seg(t, T.sat0, T.sat0 + 0.2));
  } else {
    pos = flight(G, t);
    const a = flight(G, t - 1 / 120), b = flight(G, t + 1 / 120);
    const vx = (b.x - a.x) * 60, vy = (b.y - a.y) * 60, speed = Math.hypot(vx, vy);        // px per second
    angle = Math.atan2(vy, vx);
    stretch = 1 + Math.min(2.5, speed / 620);                                               // up to 3.5x its diameter
    const grow = E.inOutCubic(seg(t, lerp(T.burst, T.fly1, 0.58), T.fly1));
    d = lerp(G.dot * 1.18, G.target.d, grow) * lerp(1.16, 1, E.outBack(seg(t, T.fly1, T.settle1)));
    glow = 0.55 + Math.min(0.4, speed / 3000);
    sat.style.opacity = "1";
  }
  const len = d * stretch;
  sat.style.width = len + "px";
  sat.style.height = d + "px";
  sat.style.boxShadow = "0 0 " + (14 + 26 * (stretch - 1)) + "px rgba(255,255,255," + glow.toFixed(2) + "), 0 0 2px rgba(255,255,255,.9)";
  place(sat, pos.x - Math.cos(angle) * (len - d) / 2, pos.y - Math.sin(angle) * (len - d) / 2, len, d, "rotate(" + angle + "rad)");

  // --- three trail bits: appear where the wordmark was, drift left / down-left, shrink to nothing
  [[el.bit1, -0.9, 0.35, 150, 12, "rgba(255,255,255,.6)", 0.06], [el.bit2, -0.75, 0.75, 110, 8, "#9ECD59", 0.10], [el.bit3, -1, 0.05, 90, 6, "rgba(255,255,255,.35)", 0.14]].forEach((bt) => {
    const p = seg(t, T.burst + bt[6], T.fly1 - 0.1), e = E.outCubic(p);
    const x = G.cx - G.lw * 0.18 + bt[1] * bt[3] * e, y = G.cy + bt[2] * bt[3] * e;
    bt[0].style.width = bt[0].style.height = bt[4] + "px";
    bt[0].style.background = bt[5];
    bt[0].style.opacity = String(p <= 0 || p >= 1 ? 0 : 1);
    place(bt[0], x, y, bt[4], bt[4], "scale(" + (1 - p * p) + ")");         // drifts fast then slows, shrinks late
  });

  // --- hand-off: "Halo," rises, the dashed edge wipes in from the left, the label follows
  const hi = el.hi, edge = el.nameEdge, slot = el.nameSlot, plus = el.namePlus, plusSvg = el.namePlusSvg;
  const hp = E.outCubic(seg(t, T.fly1 - 0.45, T.fly1 + 0.15));
  hi.style.opacity = String(hp);
  hi.style.transform = "translateY(" + (16 * (1 - hp)) + "px)";
  hi.style.filter = hp < 1 ? "blur(" + (6 * (1 - hp)) + "px)" : "none";
  const ep = E.inOutCubic(seg(t, T.fly1 - 0.1, T.fly1 + 0.4));
  edge.style.clipPath = "inset(0 " + (100 * (1 - ep)) + "% 0 0 round 22px)";
  const lp = E.outCubic(seg(t, T.fly1 + 0.05, T.settle1 + 0.1));
  slot.style.opacity = String(lp);
  slot.style.transform = "translateX(" + (-10 * (1 - lp)) + "px)";
  const done = t >= T.settle1;
  plus.style.opacity = done ? "1" : "0";                                 // the flying dot IS the + until it has landed
  plusSvg.style.opacity = String(E.outCubic(seg(t, T.settle1, T.end)));
  plusSvg.style.transform = "rotate(" + (-90 * (1 - E.outBack(seg(t, T.settle1, T.end)))) + "deg)";
  if (done) sat.style.opacity = "0";
}

/** After the intro: the hand-off row goes back to its stylesheet (the reference's removeAttribute('style')). */
export function clearIntroStyles(el) {
  [el.hi, el.nameEdge, el.nameSlot, el.namePlus, el.namePlusSvg].forEach((node) => {
    if (node) node.removeAttribute("style");
  });
}
