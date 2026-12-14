// Checks design-request-rules.js against answers produced by the database (rules.vectors.json).
// Run:  node rules.test.js      (no packages needed)
const R = require('./design-request-rules.js');
const V = require('./rules.vectors.json');
let checks = 0, failures = [];
const fail = (what, got, want) => { if (failures.length < 25) failures.push(`${what}\n     got:  ${JSON.stringify(got)}\n     want: ${JSON.stringify(want)}`); else failures.push(''); };

for (const t of V.text) {
  checks++;
  const clean = R.cleanText(t.input);
  if (clean !== t.clean) { fail(`cleanText(${JSON.stringify(t.input).slice(0, 80)})`, clean, t.clean); continue; }
  for (const field of ['name', 'division', 'title', 'other', 'detail']) {
    checks++;
    const got = R.textProblem(t.input, field), want = t[field];
    // the phrase tripwire exists only in the database: there the browser may say anything except a character problem
    if (want === 'blocked_phrase') { if (got === 'bad_char' || got === 'bad_start' || got === 'missing') fail(`textProblem(${field}) on a tripwire phrase`, got, 'not a character problem'); continue; }
    if (got !== want) fail(`textProblem(${JSON.stringify(t.input).slice(0, 80)}, ${field})`, got, want);
  }
}
for (const l of V.links) { checks++; const got = R.linkProblem(l.link); if (got !== l.problem) fail(`linkProblem(${JSON.stringify(l.link).slice(0, 90)})`, got, l.problem); }
for (const s of V.sizes) {
  checks++;
  // the database receives a number; "NaN" and huge values are sent as such by the vectors
  const value = s.value === null ? null : (s.value === 'NaN' ? NaN : Number(s.value));
  const got = R.sizeProblem(value, s.unit, s.optional);
  if (got !== s.problem) fail(`sizeProblem(${s.value}, ${s.unit}, optional=${s.optional})`, got, s.problem);
}

// what people really paste -> after normalizeLink the database must accept it
const messy = [
  ['pinterest.com/pin/123', 'https://pinterest.com/pin/123'],
  ['  WWW.Instagram.com/p/AbC_1/?igsh=x%3D ', 'https://www.instagram.com/p/AbC_1/?igsh=x%3D'],
  ['http://Example.com/Path?a=1', 'https://example.com/Path?a=1'],
  ['HTTPS://Drive.Google.com/file/d/1AbC/view?usp=sharing', 'https://drive.google.com/file/d/1AbC/view?usp=sharing'],
  ['https://example.com/a b/c', 'https://example.com/ab/c'],
  ['https://example.com/?tags[]=poster&q="promo"', 'https://example.com/?tags%5B%5D=poster&q=%22promo%22'],
  ['https://example.com/100%_off', 'https://example.com/100%25_off'],
  ['https://example.com/a|b^c`d{e}f$g\'h<i>j', 'https://example.com/a%7Cb%5Ec%60d%7Be%7Df%24g%27h%3Ci%3Ej'],
  ['https://id.wikipedia.org/wiki/Poster_(seni)', 'https://id.wikipedia.org/wiki/Poster_(seni)'],
  ['https://example.com/caf' + String.fromCharCode(233), 'https://example.com/caf%C3%A9'],
];
for (const [input, want] of messy) {
  checks++;
  const got = R.normalizeLink(input);
  if (got !== want) fail(`normalizeLink(${JSON.stringify(input)})`, got, want);
  else if (R.linkProblem(got) !== null) fail(`normalizeLink result must be accepted: ${got}`, R.linkProblem(got), null);
}
// things normalizeLink must NOT rescue
for (const input of ['javascript:alert(1)', 'data:text/html,x', 'https://user@evil.example/', 'https://192.168.1.1/', 'https://localhost/', 'https://example.com:8080/', 'mailto:a@b.co', 'https://xn--pple-43d.com/']) {
  checks++;
  if (R.linkProblem(R.normalizeLink(input)) === null) fail(`must stay refused after normalizeLink: ${input}`, null, 'a problem');
}
// numbers typed by people
for (const [text, want] of [['29,7', 29.7], ['29.7', 29.7], [' 42 ', 42], ['1e3', NaN], ['0x10', NaN], ['', NaN], ['12abc', NaN], ['-5', NaN], ['1.234.567', NaN]]) {
  checks++;
  const got = R.parseNumber(text);
  if (!(Object.is(got, want) || (Number.isNaN(got) && Number.isNaN(want)))) fail(`parseNumber(${JSON.stringify(text)})`, got, want);
}

const shown = failures.filter(Boolean);
shown.forEach((f) => console.log('FAIL ' + f));
console.log(`${checks - failures.length} of ${checks} checks passed` + (failures.length ? `  <<< ${failures.length} FAILURES` : ''));
process.exit(failures.length ? 1 : 0);
