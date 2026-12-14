// The pictures of /design-request (update v8 file 02 §3), ported from the SVG string builders of
// reference-implementation/design-request.js (ICON, typeScene, detailScene, sizeScene, linksScene,
// deadlineScene) to JSX.
//
// SECURITY (file 06 §2 rule 3): every picture is drawn from fixed shapes and NUMBERS or IDS passed
// in as props. None of them ever receives text a person typed, and nothing here builds markup
// from strings (no innerHTML, no dangerouslySetInnerHTML).

export const INK = "#A7A5B4", DIM = "#4A4856", PAPER = "#F5F4F8", GREEN = "#9ECD59";

/** "29.7" -> "29,7" (Indonesian decimal comma), at most 2 decimals. */
export function fmt(n) {
  return String(Math.round(n * 100) / 100).replace(".", ",");
}

// ---------------------------------------------------------------- tile icons (24 x 24)
const ICON = {
  feed_instagram: (<><rect x="4" y="4" width="16" height="16" rx="4" /><circle cx="12" cy="12" r="3.5" /><circle cx="16.6" cy="7.4" r=".6" fill="currentColor" /></>),
  story: (<><rect x="7" y="3" width="10" height="18" rx="2.5" /><path d="M10 6h4" /></>),
  poster: (<><rect x="6" y="3" width="12" height="18" rx="1.5" /><path d="M9 8h6M9 12h6M9 16h3" /></>),
  banner: (<><rect x="3" y="8" width="18" height="8" rx="1.5" /><path d="M5 8V5M19 8V5M7 12h10" /></>),
  x_banner: (<><rect x="8" y="3" width="8" height="15" rx="1" /><path d="M8 18l-3 3M16 18l3 3M12 18v3" /></>),
  brosur: (<path d="M4 5l5 2v14l-5-2zM9 7l6-2v14l-6 2zM15 5l5 2v14l-5-2z" />),
  kartu_nama: (<><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="8.5" cy="11" r="1.8" /><path d="M13 10h5M13 14h3M6 15h5" /></>),
  menu: (<><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 7h6M8 11h8M8 14h8M8 17h5" /></>),
  logo: (<><circle cx="12" cy="12" r="8" /><path d="M8 14c2-6 6-6 8 0M12 4v16" strokeDasharray="2 2" /></>),
  packaging: (<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12L4 7.5M12 12v9" />),
  presentasi: (<><rect x="3" y="4" width="18" height="12" rx="1.5" /><path d="M8 13v-3M12 13V8M16 13v-5M12 16v4M8 20h8" /></>),
  lainnya: (<><rect x="4" y="4" width="16" height="16" rx="4" strokeDasharray="3 3" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 16.5v.2" /></>),
};
export function TypeIcon({ id }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {ICON[id]}
    </svg>
  );
}

// ---------------------------------------------------------------- small icons of the page
export function PlusIcon({ svgRef }) {
  return (
    <svg ref={svgRef} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
  );
}
export function CheckSquareIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="5" /><path d="m8 12 3 3 5-6" /></svg>
  );
}
export function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
  );
}
export function FlagIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M5 2v20h2v-8h11l-3-5 3-5H7V2z" /></svg>
  );
}
export function CalendarIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18" /></svg>
  );
}
export function LockIcon() {
  return (
    <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#A7A5B4" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="10" width="16" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>
  );
}
const STAR_PATH = "M12 0c.9 6.6 4.5 10.2 12 12-7.5 1.8-11.1 5.4-12 12-.9-6.6-4.5-10.2-12-12C7.5 10.2 11.1 6.6 12 0z";
/** The 4-point star of the intro sparkles (white) and of the thank-you seal (currentColor). */
export function Star({ className, size, fill = "currentColor", svgRef }) {
  return (
    <svg ref={svgRef} className={className} width={size} height={size} viewBox="0 0 24 24"><path fill={fill} d={STAR_PATH} /></svg>
  );
}

// ---------------------------------------------------------------- question 1: the chosen type
const TYPE_BODY = {
  feed_instagram: (<>
    <rect x="85" y="12" width="70" height="136" rx="12" fill="#1B1A21" stroke={INK} strokeWidth="1.5" />
    <circle cx="98" cy="28" r="5" fill={DIM} />
    <rect x="108" y="25" width="30" height="5" rx="2.5" fill={DIM} />
    <rect x="91" y="40" width="58" height="58" rx="4" fill={GREEN} opacity=".9" />
    <path d="M96 90l14-16 10 10 8-7 16 13z" fill="#131218" opacity=".35" />
    <circle cx="136" cy="54" r="6" fill="#131218" opacity=".35" />
    <path d="M95 108h8M107 108h8M95 118h46M95 126h30" stroke={DIM} strokeWidth="3" strokeLinecap="round" />
  </>),
  story: (<>
    <rect x="85" y="12" width="70" height="136" rx="12" fill={GREEN} opacity=".9" />
    <rect x="85" y="12" width="70" height="136" rx="12" fill="none" stroke={INK} strokeWidth="1.5" />
    <path d="M92 20h16M112 20h16M132 20h16" stroke="#131218" strokeWidth="2.5" strokeLinecap="round" opacity=".5" />
    <circle cx="98" cy="34" r="5" fill="#131218" opacity=".45" />
    <rect x="100" y="70" width="40" height="8" rx="4" fill="#131218" opacity=".5" />
    <rect x="106" y="84" width="28" height="6" rx="3" fill="#131218" opacity=".3" />
    <rect x="100" y="126" width="40" height="12" rx="6" fill="#131218" opacity=".5" />
  </>),
  poster: (<>
    <path d="M20 140h200" stroke={DIM} strokeWidth="1.5" />
    <rect x="88" y="18" width="70" height="100" rx="3" fill="#131218" opacity=".5" transform="translate(5 6)" />
    <rect x="85" y="16" width="70" height="100" rx="3" fill={PAPER} />
    <rect x="93" y="26" width="54" height="34" rx="2" fill={GREEN} />
    <path d="M93 70h54M93 80h40M93 90h46M93 104h22" stroke="#131218" strokeWidth="4" strokeLinecap="round" opacity=".6" />
    <circle cx="120" cy="16" r="3" fill="#FF7A7A" />
  </>),
  banner: (<>
    <path d="M30 20v128M210 20v128" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    <path d="M30 44l14 8M210 44l-14 8M30 108l14-8M210 108l-14-8" stroke={INK} strokeWidth="1.2" />
    <rect x="44" y="50" width="152" height="52" rx="3" fill={PAPER} />
    <rect x="52" y="58" width="36" height="36" rx="2" fill={GREEN} />
    <path d="M98 66h88M98 78h60M98 90h72" stroke="#131218" strokeWidth="5" strokeLinecap="round" opacity=".6" />
  </>),
  x_banner: (<>
    <path d="M92 26l56 112M148 26L92 138" stroke={DIM} strokeWidth="2" />
    <path d="M120 138v12M104 150h32" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
    <rect x="92" y="14" width="56" height="124" rx="2" fill={PAPER} />
    <rect x="99" y="22" width="42" height="42" rx="2" fill={GREEN} />
    <path d="M99 76h42M99 88h30M99 100h36M99 120h20" stroke="#131218" strokeWidth="4" strokeLinecap="round" opacity=".6" />
  </>),
  brosur: (<>
    <path d="M50 34l46 12v92l-46-12z" fill={PAPER} />
    <path d="M96 46l48-12v92l-48 12z" fill="#DAD8E2" />
    <path d="M144 34l46 12v92l-46-12z" fill={PAPER} />
    <path d="M58 50l30 8v22l-30-8z" fill={GREEN} />
    <path d="M58 92l30 8M58 104l30 8M104 60l32-8M104 74l32-8M104 88l20-5M152 52l30 8M152 66l30 8M152 80l18 5" stroke="#131218" strokeWidth="3.5" strokeLinecap="round" opacity=".5" />
  </>),
  kartu_nama: (<>
    <rect x="70" y="36" width="110" height="64" rx="6" fill="#DAD8E2" transform="rotate(-8 125 68)" />
    <rect x="62" y="62" width="116" height="68" rx="6" fill={PAPER} />
    <circle cx="84" cy="88" r="11" fill={GREEN} />
    <path d="M104 82h58M104 94h38M72 114h64" stroke="#131218" strokeWidth="4" strokeLinecap="round" opacity=".6" />
  </>),
  menu: (<>
    <rect x="78" y="12" width="84" height="136" rx="6" fill={PAPER} />
    <path d="M98 28h44" stroke={GREEN} strokeWidth="7" strokeLinecap="round" />
    <path d="M90 48h38M90 66h44M90 84h34M90 102h42M90 120h30" stroke="#131218" strokeWidth="4" strokeLinecap="round" opacity=".55" />
    <path d="M142 48h8M142 66h8M142 84h8M142 102h8M142 120h8" stroke={GREEN} strokeWidth="4" strokeLinecap="round" />
  </>),
  logo: (<>
    <path d="M40 80h160M120 10v140" stroke={DIM} strokeWidth="1" strokeDasharray="4 4" />
    <circle cx="120" cy="80" r="58" fill="none" stroke={DIM} strokeWidth="1" strokeDasharray="4 4" />
    <circle cx="120" cy="80" r="40" fill={GREEN} />
    <ellipse cx="120" cy="80" rx="58" ry="14" fill="none" stroke={PAPER} strokeWidth="6" transform="rotate(-26 120 80)" />
    <circle cx="120" cy="80" r="14" fill="#131218" opacity=".55" />
  </>),
  packaging: (<>
    <path d="M120 22l64 30v60l-64 30-64-30V52z" fill="#C9B38F" />
    <path d="M120 82l64-30v60l-64 30z" fill="#B39A72" />
    <path d="M120 82L56 52v60l64 30z" fill="#D8C6A6" />
    <path d="M88 37l64 30M152 67v22" stroke={PAPER} strokeWidth="8" opacity=".75" />
    <circle cx="88" cy="98" r="10" fill={GREEN} />
  </>),
  presentasi: (<>
    <rect x="36" y="18" width="168" height="98" rx="6" fill={PAPER} />
    <path d="M120 116v22M92 142h56" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    <path d="M52 36h60M52 50h40" stroke="#131218" strokeWidth="5" strokeLinecap="round" opacity=".6" />
    <path d="M132 98V70M150 98V52M168 98V62M186 98V40" stroke={GREEN} strokeWidth="9" strokeLinecap="round" />
    <circle cx="68" cy="84" r="14" fill="none" stroke={GREEN} strokeWidth="7" strokeDasharray="52 88" />
  </>),
  lainnya: (<>
    <rect x="70" y="30" width="100" height="100" rx="18" fill="none" stroke={INK} strokeWidth="2" strokeDasharray="7 7" />
    <path d="M108 68a13 13 0 1 1 18 12c-4 2-6 5-6 9" fill="none" stroke={GREEN} strokeWidth="6" strokeLinecap="round" />
    <circle cx="120" cy="104" r="4" fill={GREEN} />
    <path d="M186 26c.6 4.4 3 6.800 8 8-5 1.200-7.400 3.600-8 8-.6-4.400-3-6.800-8-8 5-1.200 7.400-3.600 8-8z" fill={PAPER} />
  </>),
};
const TYPE_EMPTY = (<>
  <rect x="60" y="24" width="120" height="112" rx="14" fill="none" stroke={DIM} strokeWidth="2" strokeDasharray="6 8" />
  <path d="M120 62v36M102 80h36" stroke={DIM} strokeWidth="3" strokeLinecap="round" />
</>);
/** `id`: one of the 12 type ids, or null (a dashed frame with a plus). */
export function TypeScene({ id }) {
  return (
    <svg viewBox="0 0 240 160" preserveAspectRatio="xMidYMid meet">
      <g className="idle"><g className="pop">{TYPE_BODY[id] || TYPE_EMPTY}</g></g>
    </svg>
  );
}

// ---------------------------------------------------------------- question 2: detail checklist + ring
export const CUES = [
  ["Tujuan", /tujuan|untuk|supaya|agar/],
  ["Teks", /teks|tulisan|kata|judul|headline/],
  ["Warna / gaya", /warna|gaya|style|font|tema|nuansa/],
  ["Dipakai di", /dipakai|dipasang|cetak|posting|upload|instagram|toko|outlet|event/],
];
const RING = 2 * Math.PI * 30;
/** `count`: characters as the database counts them; `cues`: one true/false per CUES line. */
export function DetailScene({ count, cues }) {
  const p = Math.min(1, count / 75);
  return (
    <svg viewBox="0 0 240 160" preserveAspectRatio="xMidYMid meet">
      <rect x="16" y="14" width="132" height="124" rx="12" fill="#1B1A21" stroke={DIM} />
      {CUES.map((c, i) => {
        const y = 38 + i * 26;
        return (
          <g key={c[0]} className={"cue" + (cues[i] ? " on" : "")}>
            <circle cx="36" cy={y} r="8" strokeWidth="1.6" />
            <path d={"M32 " + y + "l3 3 5-6"} fill="none" stroke="#131218" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <text x="52" y={y + 4} fontSize="12" fontWeight="600" fontFamily="inherit">{c[0]}</text>
          </g>
        );
      })}
      <circle cx="194" cy="70" r="30" fill="none" stroke={DIM} strokeWidth="7" />
      <circle className="ringfill" cx="194" cy="70" r="30" fill="none" stroke={GREEN} strokeWidth="7" strokeLinecap="round"
        strokeDasharray={(RING * p).toFixed(1) + " " + RING.toFixed(1)} transform="rotate(-90 194 70)" />
      <text className="num" x="194" y="76" textAnchor="middle" fontSize="17" fontWeight="800" fill={p >= 1 ? GREEN : PAPER} fontFamily="inherit">{String(Math.min(count, 9999))}</text>
      <text className="note" x="194" y="122" textAnchor="middle" fontSize="10.5" fill={INK} fontFamily="inherit">{p >= 1 ? "cukup jelas" : "min. 75"}</text>
    </svg>
  );
}

// ---------------------------------------------------------------- question 3: the size, to scale
const LABEL = { fontSize: "10.5", fontWeight: "700", fill: PAPER, fontFamily: "inherit" };
/** `L`, `W`, `H`: the parsed numbers (NaN when empty or not a number); `unit`: "cm" or "m". */
export function SizeScene({ L, W, H, unit }) {
  const u = unit, f = u === "m" ? 100 : 1;
  if (!(L > 0) || !(W > 0)) {
    return (
      <svg viewBox="0 0 240 160">
        <g className="idle">
          <rect x="65" y="26" width="110" height="80" rx="4" fill="none" stroke={DIM} strokeWidth="2" strokeDasharray="6 7" />
          <path d="M65 118h110M53 26v80" stroke={DIM} strokeWidth="1.2" />
          <text x="120" y="134" textAnchor="middle" fontSize="11" fill={INK} fontFamily="inherit">panjang</text>
          <text x="41" y="70" textAnchor="middle" fontSize="11" fill={INK} fontFamily="inherit" transform="rotate(-90 41 70)">lebar</text>
        </g>
      </svg>
    );
  }
  const Lc = L * f, Wc = W * f, Hc = H > 0 ? H * f : 0;                // everything in cm from here
  const person = Math.max(Lc, Wc, Hc) >= 60, refH = person ? 170 : 15, refW = person ? 46 : 7.2;   // compare with an adult or with a phone
  const objW = Hc ? Lc + Wc * 0.5 : Lc, objH = Hc ? Hc + Wc * 0.35 : Wc;
  const k = Math.min(150 / (objW + refW * 1.6), 96 / Math.max(objH, refH));
  const ow = objW * k, oh = objH * k, rh = refH * k, rw = refW * k, gap = Math.max(10, rw * 0.6), base = 122;
  const x0 = Math.max(34, (240 - (ow + gap + rw)) / 2 + 8), rx = x0 + ow + gap;
  const ref = person
    ? (<g fill={INK} opacity=".85" transform={"translate(" + rx + " " + (base - rh) + ") scale(" + (rh / 170) + ")"}><circle cx="23" cy="14" r="13" /><path d="M5 60c0-18 8-28 18-28s18 10 18 28v38h-9v72H14V98H5z" /></g>)
    : (<rect x={rx} y={base - rh} width={rw} height={rh} rx={Math.max(1, rw * 0.16)} fill="none" stroke={INK} strokeWidth="1.6" />);
  let shape, labels;
  if (Hc) {                                                            // a simple box when "tinggi" is filled in
    const w = Lc * k, dpx = Wc * 0.5 * k, dpy = Wc * 0.35 * k, h = Hc * k, y = base;
    shape = (<>
      <path d={"M" + x0 + " " + y + "h" + w + "v" + (-h) + "h" + (-w) + "z"} fill={GREEN} opacity=".92" />
      <path d={"M" + (x0 + w) + " " + y + "l" + dpx + " " + (-dpy) + "v" + (-h) + "l" + (-dpx) + " " + dpy + "z"} fill="#7FAB44" />
      <path d={"M" + x0 + " " + (y - h) + "l" + dpx + " " + (-dpy) + "h" + w + "l" + (-dpx) + " " + dpy + "z"} fill="#B9DE80" />
    </>);
    labels = (<>
      <text x={x0 + w / 2} y={y + 15} textAnchor="middle" {...LABEL}>{"P " + fmt(L) + " " + u}</text>
      <text x={x0 - 6} y={y - h / 2 + 4} textAnchor="end" {...LABEL}>{"T " + fmt(H)}</text>
      <text x={x0 + w + dpx / 2} y={y - h - dpy - 5} textAnchor="middle" {...LABEL}>{"L " + fmt(W)}</text>
    </>);
  } else {
    shape = (<rect x={x0} y={base - oh} width={ow} height={oh} rx="2" fill={GREEN} opacity=".92" />);
    labels = (<>
      <path d={"M" + x0 + " " + (base + 8) + "h" + ow + "M" + x0 + " " + (base + 4) + "v8M" + (x0 + ow) + " " + (base + 4) + "v8M" + (x0 - 8) + " " + (base - oh) + "v" + oh + "M" + (x0 - 12) + " " + (base - oh) + "h8M" + (x0 - 12) + " " + base + "h8"} stroke={INK} strokeWidth="1.2" />
      <text x={x0 + ow / 2} y={base + 23} textAnchor="middle" {...LABEL}>{"P " + fmt(L) + " " + u}</text>
      <text x={x0 - 16} y={base - oh / 2} textAnchor="middle" {...LABEL} transform={"rotate(-90 " + (x0 - 16) + " " + (base - oh / 2) + ")"}>{"L " + fmt(W) + " " + u}</text>
    </>);
  }
  return (
    <svg viewBox="0 0 240 160" preserveAspectRatio="xMidYMid meet">
      <path d={"M14 " + base + "h212"} stroke={DIM} strokeWidth="1.2" />
      <g className="settle">{shape}</g>
      {ref}
      {labels}
      <text x="228" y="12" textAnchor="end" fontSize="9.5" fill={INK} fontFamily="inherit">{person ? "pembanding: orang dewasa 170 cm" : "pembanding: HP 15 cm"}</text>
    </svg>
  );
}

// ---------------------------------------------------------------- question 4: mood board with five slots
const SLOTS = [[18, 14, 86, 60, -5], [112, 6, 70, 52, 4], [190, 22, 36, 44, 7], [34, 84, 64, 50, 3], [106, 68, 96, 68, -3]];
/** `count`: links added (0-5); `newest`: index of the link just added (it pops in), or null. */
export function LinksScene({ count, newest }) {
  return (
    <svg viewBox="0 0 240 160" preserveAspectRatio="xMidYMid meet">
      {SLOTS.map((s, i) => {
        const has = i < count, cx = s[0] + s[2] / 2, cy = s[1] + s[3] / 2;
        // the key changes when a slot fills, so the newly filled slot is a new element and its pop plays
        return (
          <g key={i + (has ? "-on" : "-off")} transform={"rotate(" + s[4] + " " + cx + " " + cy + ")"}>
            <g className={has && i === newest ? "pop" : undefined}>
              {has
                ? <rect x={s[0]} y={s[1]} width={s[2]} height={s[3]} rx="8" fill={i % 2 ? "#B9DE80" : GREEN} />
                : <rect x={s[0]} y={s[1]} width={s[2]} height={s[3]} rx="8" fill="none" stroke={DIM} strokeWidth="1.6" strokeDasharray="5 6" />}
              {has
                ? (<><circle cx={s[0] + 14} cy={s[1] + 14} r="6" fill="#131218" opacity=".45" /><path d={"M" + (s[0] + 8) + " " + (s[1] + s[3] - 12) + "h" + (s[2] - 24)} stroke="#131218" strokeWidth="4" strokeLinecap="round" opacity=".4" /></>)
                : <path d={"M" + cx + " " + (cy - 6) + "v12M" + (cx - 6) + " " + cy + "h12"} stroke={DIM} strokeWidth="2" strokeLinecap="round" />}
            </g>
          </g>
        );
      })}
    </svg>
  );
}

// ---------------------------------------------------------------- question 5: the road to the deadline
/** Where the flag stands for a deadline `days` after today (the same formula as the reference). */
export function flagX(days) {
  return Math.min(214, 66 + Math.min(days, 60) * 2.6);
}
/** `days`: days from today to the chosen date, or null when none is chosen; `dx`: how far the flag
 *  slides in from (the previous choice minus this one, in picture units). */
export function DeadlineScene({ days, dx, flagKey }) {
  const has = days !== null, x = has ? flagX(days) : 0;
  return (
    <svg viewBox="0 0 240 160" preserveAspectRatio="xMidYMid meet">
      <path d="M26 92h188" stroke={DIM} strokeWidth="3" strokeLinecap="round" />
      <path d="M26 92h40" stroke="#FF7A7A" strokeWidth="3" strokeLinecap="round" opacity=".7" />
      {has && <path d={"M66 92H" + x} stroke={GREEN} strokeWidth="3" strokeLinecap="round" />}
      <circle cx="26" cy="92" r="6" fill={PAPER} />
      <text x="26" y="116" textAnchor="middle" fontSize="10.5" fill={INK} fontFamily="inherit">hari ini</text>
      <circle cx="66" cy="92" r="4" fill={GREEN} />
      <text x="66" y="116" textAnchor="middle" fontSize="10.5" fill={INK} fontFamily="inherit">H+2</text>
      {has ? (
        <>
          {/* a new key for every new date: the flag is a new element, so its slide plays again */}
          <g key={flagKey} className="flag" style={{ "--dx": dx.toFixed(1) + "px" }}>
            <path d={"M" + x + " 92V42"} stroke={GREEN} strokeWidth="2" />
            <path d={"M" + x + " 42h26l-6 9 6 9h-26z"} fill={GREEN} />
            <circle cx={x} cy="92" r="6" fill={GREEN} />
          </g>
          <text x="120" y="26" textAnchor="middle" fontSize="15" fontWeight="800" fill={PAPER} fontFamily="inherit">{days + " hari lagi"}</text>
        </>
      ) : (
        <text x="120" y="50" textAnchor="middle" fontSize="12" fill={INK} fontFamily="inherit">pilih tanggal di kalender</text>
      )}
    </svg>
  );
}
