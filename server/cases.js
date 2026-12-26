// 0.70.3 moderation cases: player reports, chat filter strikes and ban appeals. Each case keeps the recent chat of the
// people involved, gets an AI suggestion when AI review is on, and waits for the keeper's decision, which the
// server then carries out (warn, mute, ban, lift a ban). Kept in DATA_DIR/cases.json.
'use strict';
const fs = require('fs'), path = require('path');

module.exports = function makeCases(o) {
  const { dir, writeAtomic, writeAtomicSync, ai } = o;
  const FILE = path.join(dir, 'cases.json');
  let st = { n: 0, cases: [] };
  try { const s = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (s && Array.isArray(s.cases)) st = s; } catch (e) { }
  const save = (sync) => { const t = JSON.stringify(st); if (sync) { try { writeAtomicSync(FILE, t); } catch (e) { } } else writeAtomic(FILE, t); };
  const get = (id) => st.cases.find(c => c.id === id);
  // the decided history of an account, newest first, for the AI and the keeper
  const historyOf = (acct) => st.cases.filter(c => c.subject && c.subject.acct === acct && c.decision).map(c => ({ at: c.decision.at.slice(0, 10), type: c.type, action: c.decision.action })).reverse();
  function trim() {   // keep every open case and the newest 2000 decided ones
    const open = st.cases.filter(c => !c.decision), done = st.cases.filter(c => c.decision);
    if (done.length > 2000) st.cases = open.concat(done.slice(done.length - 2000)).sort((a, b) => a.made < b.made ? -1 : 1);
  }
  const api = {
    // { type: report|strike|appeal, subject: { acct, user, rider }, reporter?, text, context: [lines], ban? }
    add(c) {
      // one open case per subject and type: a new report about the same rider joins the open one
      const same = st.cases.find(x => !x.decision && x.type === c.type && x.subject.acct && x.subject.acct === c.subject.acct && c.type !== 'appeal');
      if (same) {
        same.more = (same.more || []).concat([{ at: new Date().toISOString(), reporter: c.reporter, text: c.text }]).slice(-20);
        const seen = new Set(same.context.map(l => l.at + l.from + l.txt)); for (const l of c.context || []) if (!seen.has(l.at + l.from + l.txt)) same.context.push(l);
        same.context = same.context.slice(-80); same.ai = null; save(); api.review(same.id); return same;
      }
      const id = 'c' + (++st.n);
      const k = Object.assign({ id, made: new Date().toISOString(), status: 'open', ai: null, decision: null, history: c.subject && c.subject.acct ? historyOf(c.subject.acct) : [] }, c);
      st.cases.push(k); trim(); save(); api.review(id); return k;
    },
    review(id) {
      const c = get(id); if (!c || !ai || c.decision) return false;
      c.ai = { pending: true }; save();
      ai.review(c, (out) => { const k = get(id); if (!k) return; k.ai = out; save(); });
      return true;
    },
    list(status) {
      const all = st.cases.slice().reverse();
      if (status === 'open') return all.filter(c => !c.decision);
      if (status === 'decided') return all.filter(c => c.decision).slice(0, 200);
      return all.slice(0, 300);
    },
    get,
    openAppeal(acct) { return st.cases.find(c => c.type === 'appeal' && !c.decision && c.subject.acct === acct); },
    lastAppeal(acct, banMade) { return st.cases.filter(c => c.type === 'appeal' && c.subject.acct === acct && (!banMade || c.made >= banMade)).pop(); },
    decide(id, d) { const c = get(id); if (!c || c.decision) return null; c.decision = Object.assign({ at: new Date().toISOString() }, d); c.status = 'decided'; save(); return c; },
    historyOf, save,
    aiOn: !!ai,
  };
  return api;
};
