"use client";

// The Design Request form (/design-request, update v8 files 01, 02 and 06): intro -> "Halo," ->
// five questions -> review -> thank you. A React port of reference-implementation/design-request.js;
// every screen, sentence, limit, timing and easing comes from there ("port it, don't redesign it").
//
// SECURITY (06 §2):
//   - What people type is only ever put on the page as React text ({value}) or as an input's
//     value. No dangerouslySetInnerHTML, innerHTML, eval or new Function anywhere in this feature;
//     the pictures (scenes.js) are JSX that take numbers and ids.
//   - The text rules come from lib/design-request/design-request-rules.js, used UNCHANGED. The
//     database checks everything again and has the final say: never loosen the page to get past it.
//   - Only the two database functions (lib/design-request/api.js). Links are shown as text and
//     never fetched. Nothing from the address bar fills in or changes the form (the development
//     helpers in api.js are dead code on the live site). No console.log of answers.
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import R from "@/lib/design-request/design-request-rules";
import { devParam, getDesignRequestApi } from "@/lib/design-request/api";
import { MONTHS, addDays, diffDays, isISODate, longDate, parseISO, shortDate, toISO } from "@/lib/design-request/dates";
import { asset } from "@/lib/site";
import { T, clearIntroStyles, measure, renderIntro } from "./intro";
import {
  CUES, CalendarIcon, CheckSquareIcon, CloseIcon, DeadlineScene, DetailScene, FlagIcon, LinksScene, LockIcon,
  PlusIcon, SizeScene, Star, TypeIcon, TypeScene, flagX, fmt,
} from "./scenes";

// =========================================================================== fixed content
const TYPES = [
  { id: "feed_instagram", label: "Feed Instagram" }, { id: "story", label: "Story" }, { id: "poster", label: "Poster" },
  { id: "banner", label: "Banner / Spanduk" }, { id: "x_banner", label: "X-Banner" }, { id: "brosur", label: "Brosur / Flyer" },
  { id: "kartu_nama", label: "Kartu Nama" }, { id: "menu", label: "Menu" }, { id: "logo", label: "Logo" },
  { id: "packaging", label: "Packaging" }, { id: "presentasi", label: "Presentasi" }, { id: "lainnya", label: "Lainnya" },
];
const TYPE_IDS = TYPES.map((t) => t.id);
function typeLabel(id) {
  for (let i = 0; i < TYPES.length; i++) if (TYPES[i].id === id) return TYPES[i].label;
  return "";
}
// one-tap sizes that only fill the number boxes (planner's choice, 01 §3.3: remove if the owner asks)
const PRESETS = {
  feed_instagram: [["1:1", "cm", 10, 10], ["4:5", "cm", 10, 12.5]], story: [["9:16", "cm", 9, 16]],
  poster: [["A3", "cm", 29.7, 42], ["A2", "cm", 42, 59.4]], banner: [["3 x 1 m", "m", 3, 1], ["5 x 1 m", "m", 5, 1]],
  x_banner: [["60 x 160", "cm", 60, 160], ["80 x 180", "cm", 80, 180]], brosur: [["A4", "cm", 21, 29.7], ["A5", "cm", 14.8, 21]],
  kartu_nama: [["9 x 5,5", "cm", 9, 5.5]], menu: [["A4", "cm", 21, 29.7], ["A3", "cm", 29.7, 42]], presentasi: [["16:9", "cm", 33.87, 19.05]],
};
const STARTERS = ["Tujuan: ", "Teks yang harus ada: ", "Warna/gaya: ", "Dipakai di: "];
const DRAFT_KEY = "beyondcy_design_request_draft_v1";
const EMPTY = { name: "", division: "", type: null, other: "", title: "", detail: "", unit: "cm", len: "", wid: "", hei: "", links: [], deadline: null, token: null };
const MESSAGES = {
  missing: "Wajib diisi.", bad_char: "Ada karakter yang tidak bisa dipakai: ", bad_start: "Awali dengan huruf atau angka.",
  too_short: "Masih terlalu pendek.", too_long: "Terlalu panjang.", too_few_words: "Tulis minimal 6 kata supaya jelas.", too_many_lines: "Terlalu banyak baris.",
  blocked_phrase: "Teks ini berisi perintah atau kode yang tidak diizinkan. Tulis kebutuhan desainnya dengan kalimat biasa.",
  not_a_number: "Isi dengan angka.", too_small: "Angkanya terlalu kecil.", too_large: "Angkanya terlalu besar.", too_many_decimals: "Maksimal 2 angka di belakang koma.",
  not_https: "Link harus diawali https://", bad_host: "Alamat situsnya tidak valid.", bad_escape: "Link tidak valid.", duplicate: "Link ini sudah ditambahkan.", too_many: "Maksimal 5 link.",
  too_soon: "Paling cepat lusa (H+2).", too_far: "Paling lama 1 tahun dari sekarang.", not_allowed: "Pilihan tidak valid.",
};
const QUESTIONS = ["Design apa yang mau di-request?", "Jelaskan detail request kamu", "Ukuran design?", "Ada link referensi design?", "Tanggal berapa ekspektasi selesai?", "Cek lagi sebelum dikirim"];
// the database's `field` (07 §3) -> the question it belongs to (-1 = the "Halo," screen) ...
const FIELD_STEP = { name: -1, division: -1, design_type: 0, design_type_other: 0, title: 0, detail: 1, size_unit: 2, size_length: 2, size_width: 2, size_height: 2, links: 3, deadline: 4 };
// ... and the error line on that question that shows the sentence
const FIELD_ERROR = { design_type: "type", design_type_other: "other", title: "title", detail: "detail", size_unit: "size", size_length: "len", size_width: "wid", size_height: "hei", links: "link", deadline: "deadline" };
// text fields: the database's name -> the key in LIMITS (and in the answers)
const TEXT_FIELD = { name: "name", division: "division", title: "title", design_type_other: "other", detail: "detail" };
const NOTICE_CLOSED = { title: "Form sedang ditutup", text: "Tim design sedang tidak menerima request baru lewat form ini. Coba lagi nanti ya." };
const NOTICE_OFFLINE = { title: "Tidak bisa terhubung", text: "Periksa koneksi internet kamu, lalu muat ulang halaman ini." };
const NO_HINT = { msg: "", bad: false };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Own key of one of the maps above (a database answer can never reach Object.prototype). */
function own(map, key) {
  return typeof key === "string" && Object.prototype.hasOwnProperty.call(map, key);
}
function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// =========================================================================== draft (01 §6)
/** The saved draft, checked field by field: anything unexpected falls back to the empty value. */
function readDraft() {
  const s = { ...EMPTY, links: [] };
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
    if (!d || typeof d !== "object" || Array.isArray(d)) return s;
    ["name", "division", "other", "title", "detail", "len", "wid", "hei"].forEach((k) => {
      if (typeof d[k] === "string") s[k] = d[k];
    });
    if (d.unit === "cm" || d.unit === "m") s.unit = d.unit;
    if (TYPE_IDS.indexOf(d.type) !== -1) s.type = d.type;
    if (isISODate(d.deadline)) s.deadline = d.deadline;
    if (Array.isArray(d.links) && d.links.length <= R.MAX_LINKS && d.links.every((l) => typeof l === "string")) {
      s.links = d.links.filter((l, i) => d.links.indexOf(l) === i);
    }
    if (typeof d.token === "string" && UUID.test(d.token)) s.token = d.token;
  } catch {
    // a broken draft, or storage blocked (private window): start empty
  }
  return s;
}
function saveDraft(s) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(s));
  } catch {
    // private window / storage full: the form still works, only the draft is not kept
  }
}
/** One random token per request (01 §4), replaced only after a success ("Request lagi"). */
function makeToken() {
  const c = window.crypto;
  if (c && typeof c.randomUUID === "function") return c.randomUUID();
  // randomUUID needs https or localhost; a phone testing `npm run dev` over the network has neither
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const r = c.getRandomValues(new Uint8Array(1))[0] & 15;
    return (ch === "x" ? r : (r & 3) | 8).toString(16);
  });
}

// =========================================================================== messages
function badCharMessage(chars) {
  return chars.length ? MESSAGES.bad_char + chars.join(" ") : "Ada karakter yang tidak bisa dipakai.";
}
/** The sentence for a text field while typing ("" when fine). */
function textMessage(value, field) {
  const p = R.textProblem(value, field);
  if (!p) return "";
  if (p === "bad_char") return badCharMessage(R.badCharacters(R.cleanText(value), R.LIMITS[field].kind).slice(0, 6));
  if (p === "too_short") return "Minimal " + R.LIMITS[field].min + " karakter.";
  if (p === "too_long") return "Maksimal " + R.LIMITS[field].max + " karakter.";
  return MESSAGES[p];
}
/** Characters of links that a link may not contain, found with the rules file's own linkProblem. */
function linkBadCharacters(links) {
  const bad = [];
  links.forEach((l) => {
    for (const ch of String(l).slice(8)) {
      if (bad.indexOf(ch) === -1 && R.linkProblem("https://abcd.com/" + ch) === "bad_char") bad.push(ch);
    }
  });
  return bad.slice(0, 6);
}
function linkMessage(problem, link) {
  if (problem === "bad_char") return badCharMessage(linkBadCharacters([link]));
  return own(MESSAGES, problem) ? MESSAGES[problem] : "Link tidak valid.";
}
/** The sentence for a refusal from the database (07 §4), with {min} / {max} / the characters. */
function answerMessage(field, reason, s) {
  const key = own(TEXT_FIELD, field) ? TEXT_FIELD[field] : null;
  if (key && reason === "too_short") return "Minimal " + R.LIMITS[key].min + " karakter.";
  if (key && reason === "too_long") return "Maksimal " + R.LIMITS[key].max + " karakter.";
  if (reason === "bad_char" && key) return badCharMessage(R.badCharacters(R.cleanText(s[key]) || "", R.LIMITS[key].kind).slice(0, 6));
  if (reason === "bad_char" && field === "links") return badCharMessage(linkBadCharacters(s.links));
  return own(MESSAGES, reason) ? MESSAGES[reason] : "Periksa lagi isian ini.";
}

/** The intro may start once the font is in (the "+" is measured from the real text) and the logo
 *  can be drawn (a logo arriving halfway through would pop in). The reference waited for the font. */
function whenDrawable(logo) {
  const fonts = document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
  const image = logo && logo.decode ? Promise.race([logo.decode().catch(() => {}), wait(2500)]) : Promise.resolve();
  return Promise.all([fonts, image]);
}

// =========================================================================== small parts
/** "+ Tambah Nama" / "+ Tambah Divisi": a dashed pill that turns into a text box. Enter or leaving
 *  the box confirms; a confirmed pill shows the value and can be tapped again to change it. */
function Pill({ handle, value, label, ariaLabel, placeholder, autoComplete, field, filled, canEdit, onCommit, onProblem, intro }) {
  const [editing, setEditing] = useState(false);
  const [bad, setBad] = useState(false);
  const [text, setText] = useState("");
  const editingRef = useRef(false);
  const inputRef = useRef(null);

  const edit = () => {
    if (editingRef.current || !canEdit()) return;
    editingRef.current = true;
    setText(value || "");
    setEditing(true);
  };
  useImperativeHandle(handle, () => ({ edit }));
  useEffect(() => {
    if (editing && inputRef.current) inputRef.current.focus();
  }, [editing]);

  const commit = () => {
    const clean = R.cleanText(inputRef.current ? inputRef.current.value : text) || "";
    const msg = clean === "" ? "" : textMessage(clean, field);
    if (msg) {
      setBad(true);
      onProblem(msg, true);
      return false;
    }
    editingRef.current = false;
    setEditing(false);
    setBad(false);
    onCommit(clean);
    return true;
  };

  const shown = !editing && !!value;
  return (
    <div
      className={"pill" + (editing ? " editing" : "") + (shown && filled ? " filled" : "") + (bad ? " bad" : "")}
      role="button"
      tabIndex={0}
      aria-label={shown ? label + ": " + value + ". Ketuk untuk mengubah." : ariaLabel}
      onClick={edit}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) {
          e.preventDefault();
          edit();
        }
      }}
    >
      <span className="edge" ref={intro && intro.edge} />
      <span className="plus" ref={intro && intro.plus}><PlusIcon svgRef={intro && intro.plusSvg} /></span>
      <span className="slot" ref={intro && intro.slot}>
        {editing ? (
          <input
            ref={inputRef}
            type="text"
            value={text}
            placeholder={placeholder}
            maxLength={80}
            autoComplete={autoComplete}
            autoCapitalize="words"
            enterKeyHint="done"
            aria-label={label}
            onChange={(e) => {
              setText(e.target.value);
              if (bad) {
                setBad(false);
                onProblem("", false);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commit();
              }
            }}
            onBlur={() => setTimeout(() => {
              if (editingRef.current && !commit() && inputRef.current) inputRef.current.focus();
            }, 0)}
          />
        ) : shown ? <span className="value">{value}</span> : label}
      </span>
    </div>
  );
}

function Field({ id, hidden, label, htmlFor, required, optional, meter, help, extra, error, errorId, children }) {
  return (
    <div className="field" id={id} hidden={hidden}>
      <label className="label" htmlFor={htmlFor}>
        {label}
        {required && <span className="req">*</span>}
        {optional && <span className="opt">Opsional</span>}
        {meter}
      </label>
      {children}
      {help && <p className="help">{help}</p>}
      {extra}
      <p className="error" id={errorId} role="alert">{error}</p>
    </div>
  );
}

/** One question: the picture (left on desktop, on top on phones) and the fields. The whole frame is
 *  keyed by the step, so every move between questions is a new element and the slide plays. */
function StepFrame({ visual, caption, direction, bodyRef, children }) {
  return (
    <>
      {visual && (
        <div className="card-side">
          <div className="visual" id="visual" aria-hidden="true">
            {visual}
            <span className="cap">{caption}</span>
          </div>
        </div>
      )}
      <div className={"card-body step" + (direction < 0 ? " back" : "")} id="body" ref={bodyRef}>
        {children}
      </div>
    </>
  );
}

// =========================================================================== the questions
function TypeStep({ S, setS, errors, setErr, afterRender, frame }) {
  const [pop, setPop] = useState(0); // every choice pops the picture in again
  const choose = (t) => {
    setS({ type: t.id });
    setErr("type", "");
    setPop((n) => n + 1);
    if (t.id === "lainnya") afterRender(() => { const o = document.getElementById("other"); if (o) o.focus(); });
  };
  return (
    <StepFrame {...frame} visual={<TypeScene key={pop} id={S.type} />} caption={S.type ? typeLabel(S.type) : "pilih salah satu"}>
      <div className="field">
        <div className="label">Pilih jenis design<span className="req">*</span></div>
        <div className="tiles" role="group" aria-label="Jenis design">
          {TYPES.map((t) => (
            <button key={t.id} type="button" className="tile" aria-pressed={S.type === t.id} onClick={() => choose(t)}>
              <TypeIcon id={t.id} />
              <span>{t.label}</span>
            </button>
          ))}
        </div>
        <p className="error" id="typeErr" role="alert">{errors.type}</p>
      </div>
      <Field id="otherWrap" hidden={S.type !== "lainnya"} label="Design apa tepatnya?" htmlFor="other" required errorId="otherErr" error={errors.other}>
        <input className={"input" + (errors.other ? " bad" : "")} id="other" type="text" maxLength={80} placeholder="Contoh: stiker kaca toko"
          value={S.other} onChange={(e) => { setS({ other: e.target.value }); setErr("other", ""); }} />
      </Field>
      <Field label="Judul singkat request" htmlFor="title" required help="Satu kalimat pendek supaya tim design langsung paham." errorId="titleErr" error={errors.title}>
        <input className={"input" + (errors.title ? " bad" : "")} id="title" type="text" maxLength={100} placeholder="Contoh: Poster promo akhir tahun" enterKeyHint="next"
          value={S.title} onChange={(e) => { setS({ title: e.target.value }); setErr("title", ""); }} />
      </Field>
    </StepFrame>
  );
}

function DetailStep({ S, setS, errors, setErr, afterRender, frame }) {
  const area = useRef(null);
  // counted the way the database counts (01 §3.2): code points of the cleaned text
  const clean = R.cleanText(S.detail) || "";
  const n = R.length(clean);
  const low = clean.toLowerCase();
  const addStarter = (starter) => {
    const v = area.current ? area.current.value : S.detail;
    setS({ detail: v + (v && !/\n$/.test(v) ? "\n" : "") + starter });
    afterRender(() => {
      const ta = area.current;
      if (!ta) return;
      ta.focus();
      ta.setSelectionRange(ta.value.length, ta.value.length);
    });
  };
  const meter = <span className={"meter" + (n >= 75 ? " ok" : "")}>{n > 2000 ? n + " / 2000" : n + " / 75"}</span>;
  const chips = (
    <div className="chips" aria-label="Bantuan menulis">
      {STARTERS.map((s) => (
        <button key={s} type="button" className="chip" onClick={() => addStarter(s)}>{"+ " + s.replace(": ", "")}</button>
      ))}
    </div>
  );
  return (
    <StepFrame {...frame} visual={<DetailScene count={n} cues={CUES.map((c) => c[1].test(low))} />}
      caption={n >= 75 ? "siap dikirim ke designer" : "makin lengkap, makin cepat dikerjakan"}>
      <Field label="Detail request" htmlFor="detail" required meter={meter} help="Minimal 75 karakter. Ketuk bantuan di bawah kalau bingung mulai dari mana."
        extra={chips} errorId="detailErr" error={errors.detail}>
        <textarea ref={area} className={"textarea" + (errors.detail ? " bad" : "")} id="detail" maxLength={2400}
          placeholder="Ceritakan sejelas mungkin: tujuannya apa, teks apa yang harus ada, warna atau gaya yang diinginkan, dan akan dipakai di mana."
          value={S.detail} onChange={(e) => { setS({ detail: e.target.value }); setErr("detail", ""); }} />
      </Field>
    </StepFrame>
  );
}

function SizeStep({ S, setS, errors, setErr, frame }) {
  const [rev, setRev] = useState(0); // every change redraws the picture with a short settle
  const redraw = () => setRev((r) => r + 1);
  const L = R.parseNumber(S.len), W = R.parseNumber(S.wid), H = S.hei === "" ? NaN : R.parseNumber(S.hei);
  const presets = own(PRESETS, S.type) ? PRESETS[S.type] : null;
  const cell = (label, optional, id, placeholder) => (
    <div>
      <label className="label" htmlFor={id}>{label}{optional ? <span className="opt">Opsional</span> : <span className="req">*</span>}</label>
      <input className={"input" + (errors[id] ? " bad" : "")} id={id} type="text" inputMode="decimal" maxLength={9} placeholder={placeholder} value={S[id]}
        onChange={(e) => { setS({ [id]: e.target.value }); setErr(id, ""); setErr("size", ""); redraw(); }} />
      <span className="unit">{S.unit}</span>
      <p className="error" id={id + "Err"}>{errors[id]}</p>
    </div>
  );
  return (
    <StepFrame {...frame} visual={<SizeScene key={rev} L={L} W={W} H={H} unit={S.unit} />} caption={S.hei ? "bentuk 3 dimensi" : "perbandingan ukuran sebenarnya"}>
      <div className="field">
        <div className="label">Satuan</div>
        <div className="seg" data-unit={S.unit} role="group" aria-label="Satuan">
          <i />
          {["cm", "m"].map((u) => (
            <button key={u} type="button" aria-pressed={S.unit === u} onClick={() => { setS({ unit: u }); redraw(); }}>{u.toUpperCase()}</button>
          ))}
        </div>
      </div>
      <div className="dims">
        {cell("Panjang", false, "len", "0")}
        {cell("Lebar", false, "wid", "0")}
        {cell("Tinggi", true, "hei", "-")}
      </div>
      <p className="help">Tinggi hanya untuk benda 3 dimensi (misalnya box atau standing display). Kosongkan kalau designnya datar.</p>
      {presets && (
        <div className="field">
          <div className="label">{"Ukuran umum untuk " + typeLabel(S.type)}</div>
          <div className="chips" aria-label="Ukuran umum">
            {presets.map((p) => (
              <button key={p[0]} type="button" className="chip" onClick={() => {
                setS({ unit: p[1], len: fmt(p[2]), wid: fmt(p[3]), hei: "" });
                ["len", "wid", "hei", "size"].forEach((k) => setErr(k, ""));
                redraw();
              }}>{p[0]}</button>
            ))}
          </div>
        </div>
      )}
      <p className="error" id="sizeErr" role="alert">{errors.size}</p>
    </StepFrame>
  );
}

function LinksStep({ S, errors, setErr, linkText, setLinkText, linkInput, addLink, removeLink, newest, frame }) {
  return (
    <StepFrame {...frame} visual={<LinksScene count={S.links.length} newest={newest} />}
      caption={S.links.length ? S.links.length + " dari 5 referensi" : "belum ada referensi"}>
      <Field label="Link referensi" htmlFor="link" optional
        help="Tidak wajib, tapi contoh design yang kamu suka sangat membantu designer menangkap maksudmu. Maksimal 5 link."
        extra={<div className="linkrow" style={{ marginTop: 10 }}><button type="button" className="btn" style={{ minHeight: 46 }} onClick={addLink}>+ Tambah link</button></div>}
        errorId="linkErr" error={errors.link}>
        <input ref={linkInput} className={"input" + (errors.link ? " bad" : "")} id="link" type="url" inputMode="url"
          placeholder="Tempel link Pinterest, Instagram, Drive, Canva..." autoCapitalize="off" autoComplete="off" spellCheck={false} enterKeyHint="done"
          value={linkText}
          onChange={(e) => { setLinkText(e.target.value); setErr("link", ""); }}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addLink(); } }}
          onPaste={() => setTimeout(addLink, 0)} />
      </Field>
      {/* text only: a link is never fetched, previewed or turned into an image (01 §3.4, 06 §2 rule 6) */}
      <ul className="links">
        {S.links.map((l, i) => {
          const host = R.linkHost(l);
          return (
            <li key={l}>
              <span className="fav">{host.charAt(0).toUpperCase()}</span>
              <span>
                <span className="host">{host}</span>
                <span className="path">{l.slice(8 + (l.slice(8, 12) === "www." ? 4 : 0) + host.length) || "/"}</span>
              </span>
              <button type="button" className="x" aria-label={"Hapus link " + host} onClick={() => removeLink(i)}><CloseIcon /></button>
            </li>
          );
        })}
      </ul>
    </StepFrame>
  );
}

function DeadlineStep({ S, info, errors, onPick, frame }) {
  const [view, setView] = useState(() => {
    const d = parseISO((S.deadline || info.min_deadline).slice(0, 8) + "01");
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
  });
  const [dx, setDx] = useState(0); // the flag slides from the previous choice to the new one
  const { y, m } = view;
  const first = new Date(Date.UTC(y, m, 1)), days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const move = (delta) => {
    const d = new Date(Date.UTC(y, m + delta, 1));
    setView({ y: d.getUTCFullYear(), m: d.getUTCMonth() });
  };
  const pick = (iso) => {
    const before = S.deadline ? flagX(diffDays(S.deadline, info.today)) : null;
    setDx(before === null ? 0 : before - flagX(diffDays(iso, info.today)));
    onPick(iso);
  };
  const cells = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((d, i) => <span key={"w" + i} className={"dow" + (i === 0 ? " sun" : "")}>{d}</span>);
  for (let b = 0; b < first.getUTCDay(); b++) cells.push(<span key={"b" + b} />);
  for (let d = 1; d <= days; d++) {
    const iso = toISO(new Date(Date.UTC(y, m, d))), off = iso < info.min_deadline || iso > info.max_deadline;
    const cls = "day" + (iso === info.today ? " today" : "") + (off && iso > info.today && iso < info.min_deadline ? " locked" : "") +
      (iso === info.min_deadline ? " first" : "") + (iso === S.deadline ? " sel" : "");
    cells.push(
      <button key={iso} type="button" className={cls} disabled={off} aria-pressed={iso === S.deadline}
        aria-label={longDate(iso) + (iso === info.today ? " (hari ini)" : "")} onClick={() => pick(iso)}>{d}</button>
    );
  }
  const n = S.deadline ? diffDays(S.deadline, info.today) : null;
  return (
    <StepFrame {...frame} visual={<DeadlineScene days={n} dx={dx} flagKey={S.deadline || ""} />} caption="pengerjaan butuh minimal 2 hari">
      <div className="cal">
        <div className="cal-head">
          <button type="button" aria-label="Bulan sebelumnya" disabled={toISO(first) <= info.today.slice(0, 8) + "01"} onClick={() => move(-1)}>&lsaquo;</button>
          <b>{MONTHS[m] + " " + y}</b>
          <button type="button" aria-label="Bulan berikutnya" disabled={toISO(new Date(Date.UTC(y, m + 1, 1))) > info.max_deadline} onClick={() => move(1)}>&rsaquo;</button>
        </div>
        <div className="cal-grid" role="grid">{cells}</div>
      </div>
      <div className="cal-note" role="status">
        {S.deadline
          ? <span>Selesai dalam <b>{n + " hari"}</b>{" · " + longDate(S.deadline)}</span>
          : <span>{"Paling cepat lusa: " + longDate(info.min_deadline) + "."}</span>}
      </div>
      <p className="help">Hari ini ditandai lingkaran. Hari ini dan besok tidak bisa dipilih. Sabtu, Minggu, dan tanggal merah boleh.</p>
      <p className="error" id="deadlineErr" role="alert">{errors.deadline}</p>
    </StepFrame>
  );
}

/** The request as the card the design team will see (references/cards-design-request.jpg). */
function ReviewStep({ S, info, onEdit, frame }) {
  const days = diffDays(S.deadline, info.today);
  const level = days <= 3 ? ["urgent", "Mendesak"] : days <= 7 ? ["soon", "Segera"] : ["normal", "Normal"];
  const size = fmt(R.parseNumber(S.len)) + " × " + fmt(R.parseNumber(S.wid)) + (S.hei.trim() ? " × " + fmt(R.parseNumber(S.hei)) : "") + " " + S.unit;
  const kind = S.type === "lainnya" ? R.cleanText(S.other) : typeLabel(S.type);
  const row = (label, value, target) => (
    <li key={label}><span>{label}</span><b>{value}</b><button type="button" onClick={() => onEdit(target)}>Ubah</button></li>
  );
  return (
    <StepFrame {...frame}>
      <div className="review-grid">
        <div>
          <p className="help" style={{ margin: "0 0 10px" }}>Beginilah request kamu akan muncul di tim design:</p>
          <div className="ticket">
            <div className="top">
              <span className={"flag " + level[0]}><FlagIcon />{level[1]}</span>
              <span className="date"><CalendarIcon />{shortDate(S.deadline)}</span>
            </div>
            <h3>{R.cleanText(S.title)}</h3>
            <p>{R.cleanText(S.detail)}</p>
            <div className="tags">
              <span className="tag">{"# " + S.division}</span>
              <span className="tag">{"# " + kind}</span>
              <span className="tag">{"# " + size}</span>
            </div>
            <hr />
            <div className="who">
              <span className="avatar">{S.name.charAt(0).toUpperCase()}</span>
              <span>{S.name}</span>
              <span className="state"><i />Baru</span>
            </div>
          </div>
        </div>
        <ul className="summary">
          {row("Jenis", kind, 0)}
          {row("Ukuran", size, 2)}
          {row("Referensi", S.links.length ? S.links.length + " link" : "Tidak ada", 3)}
          {row("Selesai", longDate(S.deadline) + " (" + days + " hari lagi)", 4)}
        </ul>
      </div>
    </StepFrame>
  );
}

// =========================================================================== the page
export default function DesignRequest() {
  // The answers (the reference's S). SRef always holds the newest answers, so a handler that runs
  // later (a paste, a retry after 0.6 s) never reads an old copy. Every change is saved as a draft.
  const SRef = useRef(EMPTY);
  const [S, setAnswers] = useState(EMPTY);
  const setS = useCallback((patch) => {
    const next = { ...SRef.current, ...patch };
    SRef.current = next;
    setAnswers(next);
    saveDraft(next);
  }, []);

  // boot (nothing visible yet) -> intro (logo animation) -> ready; or static (closed / offline)
  const [phase, setPhase] = useState("boot");
  const [screen, setScreen] = useState("hello"); // hello, wizard, thanks, notice
  const infoRef = useRef(null);
  const [info, setInfoState] = useState(null);   // { today, min_deadline, max_deadline } from the database
  const setInfo = useCallback((i) => { infoRef.current = i; setInfoState(i); }, []);
  const [notice, setNotice] = useState(NOTICE_CLOSED);
  const [hints, setHints] = useState({ hello: NO_HINT, div: NO_HINT });

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [stepKey, setStepKey] = useState(0);
  const [errors, setErrors] = useState({});
  const [linkText, setLinkText] = useState("");
  const [newestLink, setNewestLink] = useState(null);
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);               // blocks a double tap before React has re-rendered
  const [thanks, setThanks] = useState(null);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState({ msg: "", show: false });

  const apiRef = useRef(null);
  const timers = useRef({});
  const divPill = useRef(null);
  const startBtn = useRef(null);
  const bodyRef = useRef(null);
  const questionRef = useRef(null);
  const linkInput = useRef(null);

  // the intro's elements (written to directly by intro.js) and its state
  const els = useRef({});
  const elRef = useMemo(() => {
    const cache = {};
    return (name) => cache[name] || (cache[name] = (node) => { els.current[name] = node; });
  }, []);
  const nameIntro = useMemo(() => ({ edge: elRef("nameEdge"), plus: elRef("namePlus"), plusSvg: elRef("namePlusSvg"), slot: elRef("nameSlot") }), [elRef]);
  const introDone = useRef(false);
  const introRaf = useRef(0);
  const geo = useRef(null);
  const canEdit = useCallback(() => introDone.current, []);

  // Work that needs the DOM of the NEXT render (focus a field that is about to appear, scroll to an
  // error that is about to be shown): queued here and run right after that render.
  const queue = useRef([]);
  const [, setTick] = useState(0);
  const afterRender = useCallback((fn) => {
    queue.current.push(fn);
    setTick((t) => t + 1);
  }, []);
  useLayoutEffect(() => {
    if (!queue.current.length) return;
    const jobs = queue.current;
    queue.current = [];
    jobs.forEach((fn) => fn());
  });

  const showToast = useCallback((msg) => {
    setToast({ msg, show: true });
    clearTimeout(timers.current.toast);
    timers.current.toast = setTimeout(() => setToast((t) => ({ ...t, show: false })), 4200);
  }, []);
  const refreshHints = useCallback((s) => {
    setHints({
      hello: { msg: s.name ? "" : "Ketuk tombol + lalu ketik nama kamu.", bad: false },
      div: { msg: s.name && !s.division ? "Kamu dari divisi atau tim mana?" : "", bad: false },
    });
  }, []);
  const setHint = useCallback((which, msg, bad) => setHints((h) => ({ ...h, [which]: { msg, bad: !!bad } })), []);
  const setErr = useCallback((key, msg) => setErrors((e) => ((e[key] || "") === (msg || "") ? e : { ...e, [key]: msg || "" })), []);
  const go = useCallback((name) => {
    setScreen(name);
    afterRender(() => window.scrollTo(0, 0));
  }, [afterRender]);

  // ------------------------------------------------------------------ intro (file 02 §2)
  const finishIntro = useCallback(() => {
    if (introDone.current) return;
    introDone.current = true;
    cancelAnimationFrame(introRaf.current);
    geo.current = measure(els.current);
    renderIntro(T.end, geo.current, els.current);
    clearIntroStyles(els.current);
    setPhase("ready");
    refreshHints(SRef.current);
  }, [refreshHints]);

  // Start: the draft, then the form info, then the intro. The page stays empty until the intro
  // draws its first frame (the layout effect below runs before the browser paints).
  useEffect(() => {
    let alive = true;
    const draft = readDraft();
    SRef.current = draft;
    setAnswers(draft);
    const api = getDesignRequestApi();
    apiRef.current = api;
    api.info().then((i) => {
      if (!alive) return;
      setInfo(i);
      if (!i.open) {
        setNotice(NOTICE_CLOSED);
        setPhase("static");
        setScreen("notice");
        return;
      }
      const d = SRef.current.deadline;
      if (d && (d < i.min_deadline || d > i.max_deadline)) setS({ deadline: null });
      return whenDrawable(els.current.logo).then(() => { if (alive) setPhase("intro"); });
    }).catch(() => {
      if (!alive) return;
      setNotice(NOTICE_OFFLINE);
      setPhase("static");
      setScreen("notice");
    });
    const t = timers.current;
    return () => {
      alive = false;
      Object.keys(t).forEach((k) => clearTimeout(t[k]));
    };
  }, [setInfo, setS]);

  useLayoutEffect(() => {
    if (phase !== "intro") return undefined;
    const el = els.current;
    geo.current = measure(el);
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || devParam("nointro") !== null) {   // straight to the finished "Halo," screen
      finishIntro();
      return undefined;
    }
    const onResize = () => { if (!introDone.current) geo.current = measure(el); };   // rotation too
    window.addEventListener("resize", onResize);
    if (process.env.NODE_ENV !== "production") {
      // development: ?t=1.95 freezes the intro at that second; window.__introSeek(t) scrubs it
      window.__introSeek = (t) => { cancelAnimationFrame(introRaf.current); geo.current = measure(el); renderIntro(t, geo.current, el); };
      const frozen = devParam("t");
      if (frozen !== null) {
        renderIntro(parseFloat(frozen) || 0, geo.current, el);
        return () => window.removeEventListener("resize", onResize);
      }
    }
    let start = null;
    const frame = (now) => {
      if (start === null) start = now;
      const t = (now - start) / 1000;
      renderIntro(Math.min(t, T.end), geo.current, el);
      if (t < T.end) introRaf.current = requestAnimationFrame(frame);
      else finishIntro();
    };
    renderIntro(0, geo.current, el);
    introRaf.current = requestAnimationFrame(frame);
    return () => {
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(introRaf.current);
    };
  }, [phase, finishIntro]);

  // ------------------------------------------------------------------ hello
  const onNameCommit = (clean) => {
    setS({ name: clean });
    const s = SRef.current;
    refreshHints(s);
    if (s.name && !s.division && divPill.current) divPill.current.edit();   // the division box opens by itself
  };
  const onDivisionCommit = (clean) => {
    setS({ division: clean });
    const s = SRef.current;
    refreshHints(s);
    if (s.division && s.name) afterRender(() => { if (startBtn.current) startBtn.current.focus(); });
  };

  // ------------------------------------------------------------------ questions
  const renderStep = useCallback((n, dir, errs) => {
    setStep(n);
    setDirection(dir);
    setStepKey((k) => k + 1);
    setErrors(errs || {});
    setLinkText("");
    setNewestLink(null);
    afterRender(() => {
      const body = bodyRef.current;
      const f = body && body.querySelector("input, textarea");
      if (f && window.matchMedia("(min-width: 900px)").matches) f.focus();
      if (questionRef.current) questionRef.current.scrollIntoView({ block: "nearest" });
    });
  }, [afterRender]);

  const onStart = () => {
    if (!SRef.current.token) setS({ token: makeToken() });
    else saveDraft(SRef.current);
    go("wizard");
    renderStep(0, 1);
  };

  const addLink = () => {
    const link = R.normalizeLink(linkInput.current ? linkInput.current.value : "");
    if (link === "") return true;
    const s = SRef.current;
    const p = s.links.length >= R.MAX_LINKS ? "too_many" : s.links.indexOf(link) !== -1 ? "duplicate" : R.linkProblem(link);
    if (p) {
      setErr("link", linkMessage(p, link));
      return false;
    }
    setS({ links: s.links.concat([link]) });
    setLinkText("");
    setErr("link", "");
    setNewestLink(s.links.length);
    return true;
  };
  const removeLink = (i) => {
    setS({ links: SRef.current.links.filter((_, j) => j !== i) });
    setNewestLink(null);
  };

  /** Checks the question on screen; shows its problems. true when it may move on. */
  const checkStep = (n) => {
    const s = SRef.current, e = {};
    if (n === 0) {
      if (!s.type) e.type = "Pilih salah satu jenis design.";
      if (s.type === "lainnya") e.other = textMessage(s.other, "other");
      e.title = textMessage(s.title, "title");
    } else if (n === 1) {
      e.detail = textMessage(s.detail, "detail");
    } else if (n === 2) {
      [["len", false], ["wid", false], ["hei", true]].forEach(([k, optional]) => {
        const raw = s[k].trim();
        const p = raw === "" ? (optional ? null : "missing") : R.sizeProblem(R.parseNumber(raw), s.unit, optional);
        e[k] = p ? MESSAGES[p] : "";
      });
    } else if (n === 3) {
      return addLink();   // a link still in the box is added first
    } else if (n === 4) {
      const i = infoRef.current;
      if (!s.deadline || s.deadline < i.min_deadline || s.deadline > i.max_deadline) {
        setS({ deadline: null });
        e.deadline = "Pilih tanggal selesai dulu ya.";
      }
    }
    setErrors((prev) => ({ ...prev, ...e }));
    return Object.keys(e).every((k) => !e[k]);
  };

  const onBack = () => {
    if (sendingRef.current) return;
    if (step === 0) {
      go("hello");
      refreshHints(SRef.current);
      return;
    }
    renderStep(step - 1, -1);
  };
  /** After the next render: bring the first marked box or error line into view. */
  const scrollToProblem = () => afterRender(() => {
    const bad = bodyRef.current && bodyRef.current.querySelector(".bad, .error:not(:empty)");
    if (bad && bad.scrollIntoView) bad.scrollIntoView({ block: "center", behavior: "smooth" });
  });
  const onNext = () => {
    if (sendingRef.current) return;
    if (!checkStep(step)) {
      scrollToProblem();
      return;
    }
    if (step < QUESTIONS.length - 1) renderStep(step + 1, 1);
    else send(0, false);
  };

  // ------------------------------------------------------------------ send + thank you (01 §4)
  const showThanks = (r) => {
    const s = SRef.current;
    const date = isISODate(r.deadline) ? r.deadline : s.deadline;
    setThanks((prev) => ({
      key: (prev ? prev.key : 0) + 1,   // a new element each time, so the seal animation plays again
      title: "Terima kasih, " + s.name.split(" ")[0] + "!",
      code: String(r.code == null ? "" : r.code),
      deadline: date ? "Ekspektasi selesai: " + longDate(date) + "." : "",
    }));
    setCopied(false);
    setS({ ...EMPTY, name: s.name, division: s.division });   // only the name and the division remain
    go("thanks");
  };

  /** A refusal with error "invalid": back to that question, with the database's sentence. */
  const refused = (r) => {
    const field = typeof r.field === "string" ? r.field : "";
    if (field === "deadline" && isISODate(r.min_deadline)) {   // the page was left open past midnight
      const next = { ...infoRef.current, min_deadline: r.min_deadline, today: addDays(r.min_deadline, -2) };
      if (isISODate(r.max_deadline)) next.max_deadline = r.max_deadline;
      setInfo(next);
      setS({ deadline: null });
    }
    const msg = answerMessage(field, r.reason, SRef.current);
    const target = own(FIELD_STEP, field) ? FIELD_STEP[field] : 0;
    if (target === -1) {
      go("hello");
      refreshHints(SRef.current);
      setHint(field === "division" ? "div" : "hello", msg, true);
      return;
    }
    const key = own(FIELD_ERROR, field) ? FIELD_ERROR[field] : null;
    renderStep(target, -1, key ? { [key]: msg } : {});
    if (key) scrollToProblem();   // on a phone the sentence can be below the fold (the calendar is tall)
    else showToast(msg);
  };

  const send = async (attempt, tokenRenewed) => {
    sendingRef.current = true;
    setSending(true);
    const s = SRef.current;
    const payload = {
      p_client_token: s.token, p_name: s.name, p_division: s.division, p_design_type: s.type,
      p_design_type_other: s.type === "lainnya" ? R.cleanText(s.other) : null,
      p_title: R.cleanText(s.title), p_detail: R.cleanText(s.detail), p_size_unit: s.unit,
      p_size_length: R.parseNumber(s.len), p_size_width: R.parseNumber(s.wid), p_size_height: s.hei.trim() === "" ? null : R.parseNumber(s.hei),
      p_links: s.links.slice(), p_deadline: s.deadline,
    };
    let r = null;
    try {
      r = await apiRef.current.submit(payload);
    } catch {
      r = null;   // the same token is kept, so a request that did arrive is never saved twice
    }
    if (r && r.ok) {
      sendingRef.current = false;
      setSending(false);
      showThanks(r);   // duplicate: true (a retry of a request that was saved) counts as a success
      return;
    }
    if (r && r.error === "busy" && attempt < 3) {
      await wait(600 * (attempt + 1));
      send(attempt + 1, tokenRenewed);
      return;
    }
    if (r && r.error === "invalid" && r.field === "client_token" && !tokenRenewed) {   // should never happen
      setS({ token: makeToken() });
      send(0, true);
      return;
    }
    sendingRef.current = false;
    setSending(false);
    if (!r) showToast("Belum terkirim. Periksa koneksi internet lalu coba lagi.");
    else if (r.error === "closed") { setNotice(NOTICE_CLOSED); go("notice"); }
    else if (r.error === "rate_limited") showToast(r.scope === "day" ? "Terlalu banyak request hari ini. Coba lagi besok ya." : "Terlalu banyak request dalam satu jam. Coba lagi sebentar lagi.");
    else if (r.error === "invalid" && r.field !== "client_token") refused(r);
    else showToast("Belum terkirim. Coba lagi sebentar lagi.");
  };

  const onCopy = () => {
    const code = thanks ? thanks.code : "";
    const write = navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(code) : Promise.reject(new Error("no clipboard"));
    write.then(() => {
      setCopied(true);
      clearTimeout(timers.current.copy);
      timers.current.copy = setTimeout(() => setCopied(false), 1600);
    }, () => showToast("Nomor request: " + code));
  };
  const onAgain = () => {   // a new request: name and division are kept, everything else is empty
    setS({ token: makeToken() });
    go("wizard");
    renderStep(0, 1);
  };

  // ------------------------------------------------------------------ render
  const ready = phase === "ready";
  const introOver = phase === "ready" || phase === "static";
  const last = step === QUESTIONS.length - 1;
  const showDivision = ready && !!S.name;
  const showStart = showDivision && !!S.division;
  const nextLabel = sending ? "Mengirim..." : last ? "Kirim request" : step === 3 && !S.links.length ? "Lewati dulu" : "Lanjut";
  const frame = { direction, bodyRef };
  const logoSrc = asset("/design-request/beyondcy-logo.png");

  let stepView = null;
  if (screen === "wizard" && info) {
    if (step === 0) stepView = <TypeStep key={stepKey} S={S} setS={setS} errors={errors} setErr={setErr} afterRender={afterRender} frame={frame} />;
    else if (step === 1) stepView = <DetailStep key={stepKey} S={S} setS={setS} errors={errors} setErr={setErr} afterRender={afterRender} frame={frame} />;
    else if (step === 2) stepView = <SizeStep key={stepKey} S={S} setS={setS} errors={errors} setErr={setErr} frame={frame} />;
    else if (step === 3) {
      stepView = <LinksStep key={stepKey} S={S} errors={errors} setErr={setErr} linkText={linkText} setLinkText={setLinkText}
        linkInput={linkInput} addLink={addLink} removeLink={removeLink} newest={newestLink} frame={frame} />;
    } else if (step === 4) {
      stepView = <DeadlineStep key={stepKey} S={S} info={info} errors={errors} frame={frame}
        onPick={(iso) => { setS({ deadline: iso }); setErr("deadline", ""); }} />;
    } else stepView = <ReviewStep key={stepKey} S={S} info={info} frame={frame} onEdit={(target) => renderStep(target, -1)} />;
  }

  return (
    <div className={"dr" + (phase === "boot" ? " booting" : "") + (ready ? " ready" : "")} lang="id">
      <div className="backdrop" aria-hidden="true" />
      <div className="brand" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element -- a plain <img> like the reference; images are unoptimized in the static export anyway */}
        <img src={logoSrc} alt="" width="993" height="209" />
      </div>

      {/* INTRO: the logo, its satellite dot, two sparkles and three trail bits, placed by intro.js */}
      <div id="stage" aria-hidden="true" hidden={introOver}>
        {/* eslint-disable-next-line @next/next/no-img-element -- intro.js writes this element's style on every frame */}
        <img className="logo" ref={elRef("logo")} src={logoSrc} alt="" width="993" height="209" decoding="async" />
        <Star className="spark" size={26} fill="#fff" svgRef={elRef("spark1")} />
        <Star className="spark" size={16} fill="#fff" svgRef={elRef("spark2")} />
        <i className="bit" ref={elRef("bit1")} /><i className="bit" ref={elRef("bit2")} /><i className="bit" ref={elRef("bit3")} />
        <i className="sat" ref={elRef("sat")} />
      </div>
      <button className="skip" type="button" hidden={introOver} onClick={finishIntro}>Lewati</button>

      {/* 1. HELLO */}
      <section className="screen" id="hello" hidden={screen !== "hello"}>
        <div className="hello">
          <div className="hello-row">
            <h1 id="hi" ref={elRef("hi")}>Halo,</h1>
            <Pill intro={nameIntro} value={S.name} label="Tambah Nama" ariaLabel="Tambah nama" placeholder="Nama kamu" autoComplete="name"
              field="name" filled={ready} canEdit={canEdit} onCommit={onNameCommit} onProblem={(msg, bad) => setHint("hello", msg, bad)} />
          </div>
          <p className={"hint" + (hints.hello.bad ? " error" : "")} id="helloHint" role="status">{hints.hello.msg}</p>
          {/* revealed in place: the space is already reserved, so nothing jumps */}
          <div className={"hello-row " + (showDivision ? "rise" : "ghost")} id="divRow">
            <span className="sub">dari divisi</span>
            <Pill handle={divPill} value={S.division} label="Tambah Divisi" ariaLabel="Tambah divisi" placeholder="Contoh: Marketing" autoComplete="off"
              field="division" filled={ready} canEdit={canEdit} onCommit={onDivisionCommit} onProblem={(msg, bad) => setHint("div", msg, bad)} />
          </div>
          <p className={"hint" + (hints.div.bad ? " error" : "")} id="divHint" role="status">{hints.div.msg}</p>
          <div className={"cta " + (showStart ? "rise" : "ghost")} id="startCta">
            <button className="btn primary" id="startBtn" type="button" ref={startBtn} onClick={onStart}>Mulai request <span className="arrow">&rarr;</span></button>
            <small>5 pertanyaan singkat &middot; sekitar 2 menit</small>
          </div>
        </div>
      </section>

      {/* 2. THE QUESTIONS (one per screen) + REVIEW */}
      <section className="screen" id="wizard" hidden={screen !== "wizard"}>
        {stepView && (
          <div className="wizard">
            <div className="card">
              <div className="card-head">
                <div className="card-title">
                  <span className="ico" aria-hidden="true"><CheckSquareIcon /></span>
                  <h2 id="question" ref={questionRef}>{QUESTIONS[step]}</h2>
                  <span className="count" id="count">{last ? "" : step + 1 + " / 5"}</span>
                </div>
                <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={6} aria-valuenow={step + 1} id="progress">
                  <i id="bar" style={{ width: ((step + 1) / QUESTIONS.length) * 100 + "%" }} />
                </div>
              </div>
              <div className={"card-main" + (last ? " single" : "")} id="main">{stepView}</div>
              <div className="card-foot">
                <button className="btn" id="back" type="button" onClick={onBack}>Kembali</button>
                <button className={"btn primary" + (sending ? " busy" : "")} id="next" type="button" disabled={sending} onClick={onNext}>
                  <span id="nextLabel">{nextLabel}</span> <span className="arrow">&rsaquo;</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 3. THANK YOU */}
      <section className="screen" id="thanks" hidden={screen !== "thanks"}>
        {thanks && (
          <div className="thanks play" id="thanksBox" key={thanks.key}>
            <div className="seal">
              <div className="glow" />
              <svg viewBox="0 0 120 120"><circle className="ring" cx="60" cy="60" r="54" /><path className="tick" d="M38 62l15 15 30-33" /></svg>
              <Star className="star a" />
              <Star className="star b" />
              <Star className="star c" />
            </div>
            <div className="stagger">
              <h2 id="thanksTitle">{thanks.title}</h2>
              <p>Request kamu sudah masuk ke tim design Beyondcy. Simpan nomor ini kalau mau menanyakan progresnya.</p>
              <div><span className="code"><span id="thanksCode">{thanks.code}</span><button type="button" id="copyCode" onClick={onCopy}>{copied ? "Tersalin" : "Salin"}</button></span></div>
              <p id="thanksDeadline">{thanks.deadline}</p>
              <div><button className="btn primary" id="again" type="button" onClick={onAgain}>Request lagi <span className="arrow">&rarr;</span></button></div>
            </div>
          </div>
        )}
      </section>

      {/* 4. CLOSED / CANNOT CONNECT */}
      <section className="screen" id="notice" hidden={screen !== "notice"}>
        <div className="notice">
          <LockIcon />
          <h2 id="noticeTitle">{notice.title}</h2>
          <p id="noticeText">{notice.text}</p>
        </div>
      </section>

      <div className={"toast" + (toast.show ? " show" : "")} id="toast" role="alert">{toast.msg}</div>
    </div>
  );
}
