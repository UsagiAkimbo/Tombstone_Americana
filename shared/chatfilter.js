// 0.70.3 the chat filter (node and page): every line a player types (chat on every channel, whispers, emotes, gang names
// and messages, mail, rider and account names) passes through here. Links of any kind are refused, written out or
// disguised ("site dot com", "h t t p", spaced letters, look-alike letters, fullwidth letters, IP addresses, invites).
// Rough language is masked with #@%! symbols; slurs, hate, sexual violence and "go hurt yourself" lines are refused
// and count as a strike, and three strikes in ten minutes quiet the rider for ten minutes. Repeated lines and walls
// of capitals are calmed down too. The word lists are kept in ROT13 so the source doesn't display them.
(function (root) {
'use strict';
const D = (typeof require === 'function' && typeof module !== 'undefined') ? require('./data.js') : root.WWD;
const rot = (s) => s.replace(/[a-z]/gi, (c) => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - b + 13) % 26 + b); });
const LISTS = {"MASK": ["^sip?x", "^shk", "^six", "^s+h?p?x", "^sh?d", "^cuhp?x", "^spx", "^sx$", "^sxva", "^zbgureshp", "shpx", "^jgs$", "^fgsh$", "^tgsb$", "^ns$", "^fuvg", "fuvg", "^ohyfuvg", "^fu[vl]gr?$", "^penc", "^ovgpu", "ovgpu", "^ovngpu", "^ogpu", "^phag", "^gjng", "^pbpx$", "^pbpxf$", "^pbpxfhpx", "^qvpx$", "^qvpxf$", "^qvpxurnq", "^qvx$", "^chfl", "^chfvr", "^nfubyr", "^nfung", "^nefrubyr", "^nefr$", "^wnpxnf", "^qhzonf", "^onfgneq", "^qbhpur", "^cevpx$", "^juber", "^fyhg", "^fxnax", "^jnax", "^wvm", "^phz$", "^phzf$", "^phzvat$", "^phzfubg", "^gvgf?$", "^gvgvrf", "^gvglf", "^cravf", "^intvan", "^cbea", "^ceba$", "^qvyqb", "^oybjwbo", "^unaqwbo", "^evzwbo", "^ahqrf?$", "^ubeal", "^zvys", "^nany$", "^betnfz", "^znfgheong", "^wrexbs", "^rwnphyng", "^frkgvat", "^frkl?$", "^obare", "^rerpgvba", "^avccyr", "^ohxnxr", "^tnatonat", "^gubg$", "^oqfz", "^tbqqnz", "^qnzavg$", "^cvf$", "^cvfrq$", "^cvfbs", "^fpebghz", "^grfgvpyr", "^onyfnpx", "^ahgfnpx", "^dhrrs", "^fzrtzn", "^uragnv", "^baylsnaf"], "BLOCK": ["^avt(re|n|nu|nm|hu|yrg|ref|nf|tf?)?f?$", "^avtref?", "^avtn", "^arteb", "^xarrte", "^avte", "^snt", "^sntrg", "^sntbg", "^stg$", "^qlxr", "^genal", "^genavr", "^furznyr", "^ynqlobl", "^xvxr", "^xlxr", "^fcvp$", "^fcvpf$", "^fcvpx", "^jrgonpx", "^ornare", "^puvax", "^tbx$", "^tbxf$", "^tbbx", "^wnc$", "^wncf$", "^enturnq", "^gbjryurnq", "^fnaqavt", "^pnzryw", "^cnxv$", "^cnxvf$", "^wvtnobb", "^cbepuzbax", "^whatyroha", "^erqfxva", "^fdhnj$", "^ergneq", "^gneq$", "^fcnfgvp", "^zbatbybvq", "^encr", "^encvat", "^encvfg", "^zbyrfg", "^crqb", "^crqbcuvy", "^cnrqb", "^ybyvpba", "^fubgn", "^vaprfg", "^ornfgvny", "^mbbcuvy", "^xlf$", "^xlfs", "^anmv", "^uvgyre", "^urvy$", "^fvrturvy", "^1488$", "^xxx$", "^juvgrcbjre", "^tnfgur"], "PHRASES": ["xvylbhefrys", "xvylbhefryirf", "tbxvylbhefrys", "unatlbhefrys", "fyvglbhejevfg", "arpxlbhefrys", "qevaxoyrnpu", "fvrturvy", "urvyuvgyre", "juvgrcbjre", "tnfgurwrj", "tnfgur", "sbhegrrajbeqf", "fvkzvyvbajnfagrabhtu", "ubcrlbhtrgpnapre", "vjvyencrlbh", "vyencrlbh", "trgencrq", "fraqahqrf", "fubjahqrf", "fraqcvpf", "fhpxzlqvp", "fhpxzlpbpx", "rngzlnf"]};
const MASK = LISTS.MASK.map(s => new RegExp(rot(s))), BLOCK = LISTS.BLOCK.map(s => new RegExp(rot(s))), PHRASES = LISTS.PHRASES.map(rot);

// look-alike letters (Cyrillic, Greek, symbols) to plain Latin
const CONF = { 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x', 'к': 'k', 'м': 'm', 'т': 't', 'н': 'h', 'в': 'b', 'і': 'i', 'ј': 'j', 'ѕ': 's', 'ԁ': 'd', 'ɡ': 'g', 'ո': 'n', 'ս': 'u',
  'α': 'a', 'ε': 'e', 'ο': 'o', 'ρ': 'p', 'τ': 't', 'υ': 'u', 'ν': 'v', 'ι': 'i', 'κ': 'k', 'χ': 'x', 'ω': 'w', 'β': 'b', 'η': 'n', 'μ': 'u', 'ⅰ': 'i', 'ℓ': 'l', '¡': 'i', 'ß': 'b', 'ø': 'o', 'đ': 'd', 'ł': 'l', 'þ': 'p' };
const LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '9': 'g', '@': 'a', '$': 's', '!': 'i', '|': 'i', '+': 't', '€': 'e', '£': 'l', '¥': 'y', '(': 'c', '<': 'c' };
const plain = (s) => {
  let t = String(s).normalize('NFKC').toLowerCase();
  t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let o = ''; for (const ch of t) o += CONF[ch] || ch; return o;
};
const squeeze = (s) => { let o = ''; for (const ch of s) { const c = LEET[ch] || ch; if (/[a-z]/.test(c)) o += c; } return o.replace(/(.)\1+/g, '$1'); };

// ---- links ----
const TLD_STRONG = 'com|net|org|gg|io|co|uk|us|xyz|info|biz|ru|cn|tv|ly|app|dev|site|online|shop|store|link|click|top|live|fun|club|tk|ml|ga|cf|gq|pw|cc|ws|sh|ai|eu|ca|au|de|fr|jp|nl|pl|br|mx|im|fm|lol|vip|win|bet|porn|sex|xxx|cam|onion|page|bio|me|to|be|so|la|lt|lv|ee|kr|in|es|it|ch|se|no|fi|dk|at|cz|gr|tr|ir|ua|kz|vn|th|id|ph|sg|hk|tw|za|ng|ke|pk|bd|nz|ar|cl|pe|ve|uy|py|bo|ec|gt|cr|pa|do|cu|hn|ni|sv|is|am|ms|gs|tc|vg|ky|bz|ag|lc|vc|gd|tt|jm|bs|bb|pr|aw|cw|sx|mobi|name|pro|tel|asia|cat|jobs|travel|museum|aero|coop|int|edu|gov|mil|art|blog|chat|cloud|email|game|games|group|guru|host|media|news|one|plus|press|rocks|social|space|stream|tech|today|world|wtf|zone|lgbt|gay|tube|video|download|money|cash|loan|bid|trade|date|dating|men|work|party|review|science|racing|cricket|webcam|accountant|faith|stream|men';
const TLD_RE = '(?:' + TLD_STRONG + ')';
// a dot written plainly between word and ending ("site.com"), or disguised ("site (dot) com", "site dot com",
// "site . com" with spaces on both sides); a sentence break like "done. me too" is not a disguise
const TLD_SPACED = '(?:com|net|org|gg|io|xyz|ru|tv|co|uk|info|biz|ly|app|site|online|shop|store|link|club|tk|cc|ws|onion|porn|xxx)';
const DOT_DISGUISED = '(?:\\s*[\\[\\(\\{<]\\s*(?:\\.|dot|d0t|period)\\s*[\\]\\)\\}>]\\s*|\\s+(?:dot|d0t)\\s+|\\s*_dot_\\s*|\\s+[.,·•。．｡]\\s+)';
const LINK_TESTS = [
  /h\s*[t+]\s*[t+]\s*p\s*s?\s*[:;]/, /\bhxxps?\b/, /\bftp\s*:/, /:\s*\/\s*\//, /\bw\s*w\s*w\s*\d?\s*(?:[.,]|dot\b)/,
  new RegExp('[a-z0-9][a-z0-9-]*[.·•。．｡]' + TLD_RE + '(?![a-z0-9])'), new RegExp('[a-z0-9][a-z0-9-]+' + DOT_DISGUISED + TLD_SPACED + '(?![a-z])'),
  /\b\d{1,3}(?:\s*[.,]\s*\d{1,3}){3}\b/, /discord\s*(?:[.,]|dot)?\s*(?:gg|com|app|me|io)\b|\bdsc\s*[.,]\s*gg\b|discordapp|discord\s*invite/,
  /\b(?:bit|tinyurl|goo|t|ow|is|buff|cutt|rb|shorturl|tiny|rebrand)\s*[.,]\s*(?:ly|gl|co|me|cc|gd|ws|link|url|io)\b/, /\[[^\]]*\]\s*\(/, /<\s*a\s+href/, /\bmailto\s*:/,
  /(?:^|\s)@[a-z0-9_]{3,}\s*[.,]\s*[a-z]{2,}/, /\bwww\b/, /\bhttps?\b/,
];
const LINK_SQUEEZED = /https?|hxxp|dotcom|dotnet|dotorg|dotgg|dotio|dotxyz|dotru|dottv|dotme|dotly|discordgg|discordcom|wwwdot|twitchtv|youtubecom|youtube|youtu|tiktok|onlyfans|patreon|telegram|whatsapp|snapchat|pornhub|xvideo|xhamster|chaturbat/;
function hasLink(text) {
  const t = plain(text);
  for (const re of LINK_TESTS) if (re.test(t)) return true;
  // the same with spaced-out or symbol-split letters ("g o o g l e . c o m", "w-w-w")
  const joined = t.replace(/(?:\b\w\b[\s._\-*]*){4,}/g, (m) => m.replace(/[\s_\-*]+/g, ''));
  if (joined !== t) for (const re of LINK_TESTS) if (re.test(joined)) return true;
  if (LINK_SQUEEZED.test(squeeze(t))) return true;
  return false;
}

// ---- words ----
// a token's squeezed form: leet-speak mapped, letters only, repeated letters collapsed
const tok = (w) => squeeze(plain(w));
function judgeToken(sq) {
  if (!sq) return 0;
  for (const re of BLOCK) if (re.test(sq)) return 2;
  for (const re of MASK) if (re.test(sq)) return 1;
  return 0;
}
const SYMS = '#@%!$&*';
const maskOf = (w) => { let o = ''; for (let i = 0; i < w.length; i++) o += /\s/.test(w[i]) ? w[i] : SYMS[i % SYMS.length]; return o; };
function scan(text) {
  // whitespace tokens, each also split on inner punctuation ("you.idiot"), and runs of single letters joined ("f u c k")
  const parts = String(text).split(/(\s+)/); let worst = 0; const out = parts.slice();
  for (let i = 0; i < parts.length; i++) {
    const w = parts[i]; if (!w || /^\s+$/.test(w)) continue;
    let sev = judgeToken(tok(w));
    for (const sub of plain(w).split(/[^a-z0-9@$!|+]+/)) sev = Math.max(sev, judgeToken(squeeze(sub)));
    if (sev) { worst = Math.max(worst, sev); out[i] = maskOf(w); }
  }
  // single letters spelled out with spaces or dots
  const words = []; for (let i = 0; i < parts.length; i++) if (parts[i] && !/^\s+$/.test(parts[i])) words.push(i);
  for (let a = 0; a < words.length; a++) {
    if (tok(parts[words[a]]).length !== 1) continue;
    let b = a; while (b + 1 < words.length && tok(parts[words[b + 1]]).length === 1) b++;
    if (b - a >= 2) {
      const sq = words.slice(a, b + 1).map(i => tok(parts[i])).join('').replace(/(.)\1+/g, '$1');
      let sev = judgeToken(sq); for (let s = 0; s < sq.length && !sev; s++) for (let e = s + 3; e <= sq.length && !sev; e++) sev = judgeToken(sq.slice(s, e)) === 2 ? 2 : 0;
      if (!sev) for (let s = 0; s < sq.length && !sev; s++) for (let e = s + 3; e <= sq.length && !sev; e++) sev = judgeToken(sq.slice(s, e));
      if (sev) { worst = Math.max(worst, sev); for (let k = a; k <= b; k++) out[words[k]] = maskOf(parts[words[k]]); }
    }
    a = b;
  }
  // phrases across words
  const whole = squeeze(plain(text));
  if (PHRASES.some(p => whole.includes(p))) worst = 2;
  if (/(^|\D)1\s*4\s*8\s*8(\D|$)/.test(String(text))) worst = 2;
  return { worst, text: out.join('') };
}

// ---- the filter ----
// returns { ok, txt, why, strike }: ok false means the line is not sent (why says what to tell the rider)
D.chatFilter = function (text, st) {
  let t = String(text || '').replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0]/g, '').trim();
  if (!t) return { ok: false, txt: '', why: '' };
  if (hasLink(t)) return { ok: false, txt: '', why: 'Links and web addresses aren\'t allowed in chat.', strike: 0 };
  const s = scan(t);
  if (s.worst >= 2) return { ok: false, txt: '', why: 'That line was not sent: slurs, hate and threats aren\'t allowed here.', strike: 1 };
  t = s.text;
  t = t.replace(/(.)\1{4,}/g, '$1$1$1$1');                                    // "noooooooo" to "noooo"
  const letters = t.replace(/[^A-Za-z]/g, ''); if (letters.length > 12 && letters.replace(/[^A-Z]/g, '').length / letters.length > 0.7) t = t.charAt(0) + t.slice(1).toLowerCase();
  if (st) {                                                                     // the same line again and again
    const k = squeeze(plain(t)), now = Date.now(); st.recent = (st.recent || []).filter(r => now - r.t < 30000);
    if (k.length > 2 && st.recent.filter(r => r.k === k).length >= 2) return { ok: false, txt: '', why: 'You just said that.', strike: 0 };
    st.recent.push({ k, t: now }); if (st.recent.length > 10) st.recent.shift();
  }
  return { ok: true, txt: t };
};
// names: rider, gang and account names may hold no rough word, slur or link at all
D.nameAllowed = function (n) {
  const t = String(n || ''); if (!t.trim()) return false;
  if (hasLink(t)) return false;
  const s = scan(t); if (s.worst) return false;
  const sq = tok(t); for (let a = 0; a < sq.length; a++) for (let b = a + 3; b <= sq.length; b++) if (judgeToken(sq.slice(a, b)) === 2) return false;
  return true;
};
D.CHAT_STRIKES = { max: 3, window: 600000, mute: 600000 };
D._chatTest = { hasLink, scan, plain, squeeze };

if (typeof module !== 'undefined') module.exports = { D };
})(typeof window !== 'undefined' ? window : globalThis);
