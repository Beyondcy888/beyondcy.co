/* =============================================================================
 * Design Request form - text, link and size rules for the BROWSER.
 *
 * The database is the judge (13_update_v8.sql). This file mirrors its rules so
 * people see problems while they type, and so counters ("75 characters") match.
 * It was tested against the database on 3,000+ inputs (see rules.vectors.json
 * and rules.test.js). If the two ever disagree, the database wins - change this
 * file, never the database.
 *
 * Pure ASCII on purpose: every special character is written as a number, so no
 * editor, copy-paste or build tool can change what it means.
 * No dependencies. Works as a <script> (window.DRRules) and as a module.
 * ========================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DRRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------------------------------------------------------------- characters
  var LF = 10, SPACE = 32;
  function isLetter(c) {
    return (c >= 65 && c <= 90) || (c >= 97 && c <= 122) ||          // A-Z a-z
           (c >= 0xC0 && c <= 0xD6) || (c >= 0xD8 && c <= 0xF6) ||   // accented Latin letters
           (c >= 0xF8 && c <= 0x17F);
  }
  function isDigit(c) { return c >= 48 && c <= 57; }
  var PUNCT = {
    name:     " .,'-",
    division: " .,'()/&+-",
    line:     " .,;:!?'\"()/&+%@#*=_-",
    detail:   " .,;:!?'\"()/&+%@#*=_-\n"
  };
  function allowed(kind, c) {
    return isLetter(c) || isDigit(c) || PUNCT[kind].indexOf(String.fromCharCode(c)) !== -1;
  }

  // what phones type -> plain characters (same list as the database's dr_clean)
  var MAP = {};
  [0x2018, 0x2019, 0x201A, 0x201B, 0x2032].forEach(function (c) { MAP[c] = "'"; });
  [0x201C, 0x201D, 0x201E, 0x201F, 0x2033].forEach(function (c) { MAP[c] = '"'; });
  [0x2010, 0x2011, 0x2012, 0x2013, 0x2014, 0x2015, 0x2212, 0x2022, 0xB7].forEach(function (c) { MAP[c] = '-'; });
  MAP[9] = ' ';        // tab
  MAP[0xD7] = 'x';     // multiplication sign
  [0xAD, 0x200B, 0x200C, 0x200D, 0x2060, 0xFEFF].forEach(function (c) { MAP[c] = ''; });   // invisible characters

  /** Tidy text exactly like the database does before checking it. */
  function cleanText(value) {
    if (value === null || value === undefined) return null;
    var v = String(value).normalize('NFKC').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    var out = '';
    for (var i = 0; i < v.length; ) {
      var c = v.codePointAt(i);
      i += c > 0xFFFF ? 2 : 1;
      out += Object.prototype.hasOwnProperty.call(MAP, c) ? MAP[c] : String.fromCodePoint(c);
    }
    out = out.replace(/ +/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n');
    return out.replace(/^[ \n]+/, '').replace(/[ \n]+$/, '');
  }

  /** Characters of a tidied text that are NOT allowed for this kind (for highlighting). */
  function badCharacters(clean, kind) {
    var bad = [];
    for (var i = 0; i < clean.length; ) {
      var c = clean.codePointAt(i), ch = String.fromCodePoint(c);
      i += c > 0xFFFF ? 2 : 1;
      if (!allowed(kind, c) && bad.indexOf(ch) === -1) bad.push(ch);
    }
    return bad;
  }

  /** Number of characters as the database counts them (code points). */
  function length(clean) { return Array.from(clean || '').length; }

  var LIMITS = {
    name:     { kind: 'name',     min: 2,  max: 60 },
    division: { kind: 'division', min: 2,  max: 60 },
    title:    { kind: 'line',     min: 5,  max: 80 },
    other:    { kind: 'line',     min: 3,  max: 60 },
    detail:   { kind: 'detail',   min: 75, max: 2000, minWords: 6, maxLines: 60 }
  };

  /**
   * Check one text field. `field` is 'name' | 'division' | 'title' | 'other' | 'detail'.
   * Returns null when fine, otherwise one of:
   *   'missing' | 'bad_char' | 'bad_start' | 'too_short' | 'too_long' | 'too_few_words' | 'too_many_lines'
   * (The database can also answer 'blocked_phrase'; that list lives only in the database.)
   */
  function textProblem(value, field) {
    var rule = LIMITS[field], clean = cleanText(value);
    if (clean === null || clean === '') return 'missing';
    if (badCharacters(clean, rule.kind).length) return 'bad_char';
    var first = clean.codePointAt(0);
    if (!(isLetter(first) || (rule.kind !== 'name' && isDigit(first)))) return 'bad_start';
    var n = length(clean);
    if (n < rule.min) return 'too_short';
    if (n > rule.max) return 'too_long';
    if (rule.minWords) {
      var words = clean.split(/[ \n]+/).filter(function (w) {
        for (var i = 0; i < w.length; i++) if (isLetter(w.charCodeAt(i))) return true;
        return false;
      });
      if (words.length < rule.minWords) return 'too_few_words';
      if (clean.split('\n').length > rule.maxLines) return 'too_many_lines';
    }
    return null;
  }

  // -------------------------------------------------------------------- links
  var URL_REST = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789/?#&=%+@:,;!()._~*-";
  var HEX = '0123456789ABCDEFabcdef';
  var BLOCKED_TLDS = ['local', 'localhost', 'localdomain', 'internal', 'intranet', 'lan', 'home', 'corp', 'test', 'invalid', 'example', 'onion'];

  /**
   * Turn what a person typed or pasted into the form the database accepts:
   * trims, adds https://, upgrades http://, lower-cases the site name, and
   * percent-encodes characters the database does not take in a link.
   * Returns the cleaned link (it may still fail linkProblem).
   */
  function normalizeLink(input) {
    var s = String(input == null ? '' : input).trim().replace(/\s+/g, '');
    if (s === '') return '';
    if (/^http:\/\//i.test(s)) s = 'https://' + s.slice(7);
    else if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'https://' + s;
    else if (/^https:\/\//i.test(s)) s = 'https://' + s.slice(8);
    if (s.slice(0, 8) !== 'https://') return s;                     // another scheme: left as is, will be refused
    var end = s.length;
    for (var i = 8; i < s.length; i++) { var ch = s.charAt(i); if (ch === '/' || ch === '?' || ch === '#') { end = i; break; } }
    var host = s.slice(8, end).toLowerCase(), rest = s.slice(end), out = '';
    for (var j = 0; j < rest.length; ) {
      var c = rest.codePointAt(j), chr = String.fromCodePoint(c);
      j += c > 0xFFFF ? 2 : 1;
      if (chr === '%') {
        var ok = HEX.indexOf(rest.charAt(j)) !== -1 && rest.charAt(j) !== '' && HEX.indexOf(rest.charAt(j + 1)) !== -1 && rest.charAt(j + 1) !== '';
        out += ok ? '%' : '%25';
      } else if (URL_REST.indexOf(chr) !== -1) out += chr;
      else out += encodeURIComponent(chr).replace(/[!'()*]/g, function (x) { return '%' + x.charCodeAt(0).toString(16).toUpperCase(); });
    }
    return 'https://' + host + out;
  }

  /**
   * Check a link exactly like the database. Returns null when fine, otherwise
   * 'missing' | 'too_long' | 'bad_char' | 'not_https' | 'bad_host' | 'bad_escape'.
   */
  function linkProblem(link) {
    if (link === null || link === undefined || link === '') return 'missing';
    if (Array.from(link).length > 1000) return 'too_long';
    for (var i = 0; i < link.length; i++) { var c = link.charCodeAt(i); if (c < 33 || c > 126) return 'bad_char'; }
    if (link.slice(0, 8) !== 'https://') return 'not_https';
    var end = link.length;
    for (var k = 8; k < link.length; k++) { var ch = link.charAt(k); if (ch === '/' || ch === '?' || ch === '#') { end = k; break; } }
    var host = link.slice(8, end), rest = link.slice(end);
    if (host.length < 4 || host.length > 253 ||
        !/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(host) ||
        /\.\./.test(host) || /\.-/.test(host) || /-\./.test(host) ||
        /[a-z0-9-]{64}/.test(host) ||
        !/\.[a-z]{2,24}$/.test(host) ||
        /(^|\.)xn--/.test(host) ||
        BLOCKED_TLDS.indexOf(host.slice(host.lastIndexOf('.') + 1)) !== -1) return 'bad_host';
    if (rest !== '') {
      for (var m = 0; m < rest.length; m++) if (URL_REST.indexOf(rest.charAt(m)) === -1) return 'bad_char';
      if (/%([^0-9A-Fa-f]|$)/.test(rest) || /%[0-9A-Fa-f]([^0-9A-Fa-f]|$)/.test(rest) ||
          /%[01][0-9A-Fa-f]/.test(rest) || /%7[Ff]/.test(rest)) return 'bad_escape';
    }
    return null;
  }

  /** Site name of an accepted link, for display ("pinterest.com"). */
  function linkHost(link) {
    var end = link.length;
    for (var k = 8; k < link.length; k++) { var ch = link.charAt(k); if (ch === '/' || ch === '?' || ch === '#') { end = k; break; } }
    return link.slice(8, end).replace(/^www\./, '');
  }

  // --------------------------------------------------------------------- size
  /** "29,7" or "29.7" -> 29.7 ; anything that is not a plain number -> NaN. */
  function parseNumber(text) {
    var s = String(text == null ? '' : text).trim().replace(',', '.');
    return /^[0-9]{1,6}(\.[0-9]{1,6})?$/.test(s) ? Number(s) : NaN;
  }
  /**
   * Check a size number. unit is 'cm' or 'm'. Returns null when fine, otherwise
   * 'missing' | 'not_a_number' | 'too_small' | 'too_large' | 'too_many_decimals'.
   */
  function sizeProblem(value, unit, optional) {
    if (value === null || value === undefined || value === '') return optional ? null : 'missing';
    var n = typeof value === 'number' ? value : parseNumber(value);
    if (!isFinite(n)) return 'not_a_number';
    if (n < (unit === 'cm' ? 0.1 : 0.01)) return 'too_small';
    if (n > (unit === 'cm' ? 10000 : 100)) return 'too_large';
    if (Math.abs(n * 100 - Math.round(n * 100)) > 1e-7) return 'too_many_decimals';
    return null;
  }

  var DESIGN_TYPES = ['feed_instagram', 'story', 'poster', 'banner', 'x_banner', 'brosur',
                      'kartu_nama', 'menu', 'logo', 'packaging', 'presentasi', 'lainnya'];

  return {
    LIMITS: LIMITS, DESIGN_TYPES: DESIGN_TYPES, MAX_LINKS: 5,
    cleanText: cleanText, length: length, badCharacters: badCharacters, textProblem: textProblem,
    normalizeLink: normalizeLink, linkProblem: linkProblem, linkHost: linkHost,
    parseNumber: parseNumber, sizeProblem: sizeProblem
  };
});
