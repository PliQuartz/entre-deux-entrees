/* Entre deux entrées · PliQuartz
   Données, temps et affectation. Entiers en secondes depuis un même zéro. */
(function (host) {
  "use strict";
  const FORMAT = "entre-deux-entrees/1";
  const MAX = 60, LAST = 35999, BYTES = 65536, LABEL = 40;
  class Fault extends Error {
    constructor(code, key = "", row = -1) {
      super(code);
      this.code = code;
      this.key = key;
      this.row = row;
    }
  }
  function check(ok, code, key, row) {
    if (!ok) throw new Fault(code, key, row);
  }
  const two = n => String(n).padStart(2, "0");
  const clock = n => two(Math.floor(n / 60)) + ":" + two(n % 60);

  function time(value, key) {
    const s = String(value).trim();
    const m = /^([0-9]{1,3}):([0-5][0-9])$/.exec(s);
    const n = m ? +m[1] * 60 + +m[2] : /^[0-9]{1,5}$/.test(s) ? +s : NaN;
    check(Number.isInteger(n) && n <= LAST, "time", key);
    return n;
  }
  function duration(value, key) {
    const s = String(value).trim();
    check(/^[0-9]{1,4}$/.test(s) && +s <= 3600, "duration", key);
    return +s;
  }
  function record(x, fields, row) {
    check(x && typeof x === "object" && !Array.isArray(x) &&
      fields.every(f => Object.prototype.hasOwnProperty.call(x, f)) &&
      Object.keys(x).length === fields.length, "shape", "", row);
  }
  function label(s, key, row) {
    check(typeof s === "string" && s === s.trim() && s.length > 0 &&
      Array.from(s).length <= LABEL &&
      !/[\p{Cc}\p{Cs}\u2028-\u202e\u2066-\u2069\u200e\u200f\u061c]/u.test(s) &&
      /[^\p{C}\p{Z}\p{M}]/u.test(s), "label", key, row);
  }
  const int = (v, hi) => Number.isInteger(v) && v >= 0 && v <= hi;
  function validate(doc) {
    record(doc, ["format", "name", "reset", "cross", "closed", "cues"]);
    check(doc.format === FORMAT, "format");
    label(doc.name, "name");
    for (const key of ["reset", "cross"]) check(int(doc[key], 3600), "duration", key);
    check(typeof doc.closed === "boolean" && Array.isArray(doc.cues), "shape");
    check(doc.cues.length <= MAX, "many");
    const names = new Set();
    for (const [i, r] of doc.cues.entries()) {
      record(r, ["name", "at", "from", "off", "to"], i);
      label(r.name, "name", i);
      const id = r.name.normalize("NFC").toLowerCase().replace(/\s+/gu, " ");
      check(!names.has(id), "repeat", "name", i);
      names.add(id);
      for (const k of ["at", "off"]) check(int(r[k], LAST), "time", k, i);
      check(r.off > r.at, "order", "off", i);
      for (const k of ["from", "to"]) check(r[k] === "J" || r[k] === "C", "wing", k, i);
    }
    return doc;
  }

  // La syntaxe a déjà été vérifiée par JSON.parse. Ce deuxième passage refuse
  // les clés répétées, y compris échappées, et les arrondis de nombres longs.
  function literals(s) {
    const token = /"(?:[^"\\]|\\[\s\S])*"|[\[\]{}]|[-0-9][0-9eE+.\-]*/g;
    const stack = [];
    let m;
    while ((m = token.exec(s))) {
      const t = m[0];
      if (t === "{" || t === "[") {
        check(stack.length < 4, "shape");
        stack.push(new Set());
      } else if (t === "}" || t === "]") {
        stack.pop();
      } else if (t[0] === '"') {
        let i = token.lastIndex;
        while (i < s.length && /\s/.test(s[i])) i++;
        if (s[i] === ":") {
          const key = JSON.parse(t), seen = stack[stack.length - 1];
          check(seen && !seen.has(key), "duplicate");
          seen.add(key);
        }
      } else {
        check(/^(0|[1-9][0-9]{0,4})$/.test(t), "integer");
      }
    }
  }
  function decode(bytes) {
    check(bytes.byteLength <= BYTES, "large");
    let text, data;
    try {
      text = new TextDecoder("utf-8", {fatal:true}).decode(bytes);
      data = JSON.parse(text);
    } catch { throw new Fault("json"); }
    literals(text);
    return validate(data);
  }
  function encode(doc) {
    // Une réouverture peut apporter les mêmes champs dans un autre ordre.
    // La comparaison de l'historique doit alors retrouver le même état.
    const {format,name,reset,cross,closed,cues} = validate(doc);
    const entries=cues.map(({name,at,from,off,to})=>({name,at,from,off,to}));
    return JSON.stringify({format,name,reset,cross,closed,cues:entries}, null, 2) + "\n";
  }

  // Une plage de cinq colonnes, sans en-tête ni échappement CSV.
  function append(doc, raw) {
    check(raw.length <= BYTES && new TextEncoder().encode(raw).byteLength <= BYTES, "large");
    const lines = raw.replace(/\r\n?/g,"\n").replace(/\n$/, "").split("\n");
    check(lines.length + doc.cues.length <= MAX, "many");
    const wing = s => {
      const key = s.toLowerCase().replace(/\s+/g," ");
      if (["j","jardin","sr","stage right"].includes(key)) return "J";
      if (["c","cour","sl","stage left"].includes(key)) return "C";
      throw new Fault("wing");
    };
    const cues = doc.cues.slice();
    for (const [i, line] of lines.entries()) {
      const a = line.split("\t").map(s => s.trim());
      try {
        check(a.length === 5 && !a.some(s=>/^"|"$/.test(s)), "columns");
        cues.push({name:a[0], at:time(a[1]), from:wing(a[2]), off:time(a[3]), to:wing(a[4])});
        validate({...doc,cues});
      } catch (err) {
        if (err instanceof Fault) err.row = i;
        throw err;
      }
    }
    return {...doc,cues};
  }

  // Une ligne correspond à une sortie, une colonne à une entrée.
  // Affectation carrée à coûts entiers par potentiels et chemins augmentants.
  // Le coût n+1 d'une paire absente prime sur toutes les traversées possibles.
  function assign(gaps, limit) {
    const n = gaps.length, bad = n + 1;
    const zeros = () => new Int32Array(n + 1);
    const u = zeros(), v = zeros(), p = zeros(), via = zeros();
    for (let i = 1; i <= n; i++) {
      p[0] = i;
      let j = 0;
      const used = zeros(), best = zeros().fill(1000000);
      do {
        used[j] = 1;
        const a = p[j];
        let delta = 1000000, b = 0;
        for (let k = 1; k <= n; k++) {
          if (used[k]) continue;
          const gap = gaps[a - 1][k - 1];
          const cost = gap && gap.margin >= limit ? Number(gap.other) : bad;
          const reduced = cost - u[a] - v[k];
          if (reduced < best[k]) { best[k] = reduced; via[k] = j; }
          if (best[k] < delta) { delta = best[k]; b = k; }
        }
        for (let k = 0; k <= n; k++) {
          if (used[k]) { u[p[k]] += delta; v[k] -= delta; }
          else best[k] -= delta;
        }
        j = b;
      } while (p[j] !== 0);
      do {
        const k = via[j];
        p[j] = p[k];
        j = k;
      } while (j !== 0);
    }
    const pred = Array(n).fill(-1), next = Array(n).fill(-1);
    let copies = n, crosses = 0;
    for (let j = 0; j < n; j++) {
      const i = p[j + 1] - 1, gap = gaps[i][j];
      if (!gap || gap.margin < limit) continue;
      pred[j] = i;
      next[i] = j;
      copies--;
      if (gap.other) crosses++;
    }
    return {pred, next, copies, crosses};
  }
  function passage(doc, a, b) {
    const other = a.to !== b.from;
    const wait = b.at - a.off;
    const need = doc.reset + (other ? doc.cross : 0);
    const margin = wait - need;
    const blocked = other && doc.closed;
    return {other, wait, need, margin, blocked, ok: !blocked && margin >= 0};
  }
  // Depuis les entrées sans prédécesseur, retrouver toutes les sorties
  // possibles, même celles écartées pour économiser des traversées.
  function witness(gaps, pred, next) {
    const ins = new Set(), outs = new Set();
    pred.forEach((i, j) => { if (i < 0) ins.add(j); });
    for (const j of ins) {
      for (let i = 0; i < gaps.length; i++) {
        if (!gaps[i][j] || outs.has(i)) continue;
        outs.add(i);
        check(next[i] >= 0, "internal");
        ins.add(next[i]);
      }
    }
    const sorted = set => Array.from(set).sort((a,b) => a-b);
    return {ins:sorted(ins), outs:sorted(outs)};
  }
  // Observation du plan retenu. Chaque remise commence à la sortie.
  // La seconde à laquelle l'objet est prêt est exclue de l'intervalle.
  function simultaneous(rows) {
    const jobs=rows.filter(r=>r.transfer && r.transfer.need>0);
    let peak=null;
    for (const at of jobs.map(r=>r.off).sort((a,b)=>a-b)) {
      const group=jobs.filter(r=>r.off<=at && at<r.off+r.transfer.need);
      if (group.length>(peak?.copies.length??1)) {
        peak={at,copies:group.map(r=>r.copy).sort((a,b)=>a-b)};
      }
    }
    return peak;
  }
  function solve(doc) {
    validate(doc);
    const rows = doc.cues.map((c, index) => ({...c, index}))
      .sort((a,b) => a.at - b.at || a.index - b.index);
    const margins = new Set([0]);
    const gaps = rows.map(a => rows.map(b => {
      const g = passage(doc, a, b);
      if (!g.ok) return null;
      margins.add(g.margin);
      return g;
    }));
    let match = assign(gaps, 0);
    const levels = Array.from(margins).sort((a,b) => a-b);
    let lo = 0, hi = levels.length;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      const test = assign(gaps, levels[mid]);
      if (test.copies === match.copies && test.crosses === match.crosses) {
        match = test;
        lo = mid;
      } else hi = mid;
    }
    const {pred,next,copies,crosses} = match, tracks = [];
    for (let j = 0; j < rows.length; j++) {
      if (pred[j] !== -1) continue;
      const track = [];
      tracks.push(track);
      for (let k = j; k !== -1; k = next[k]) {
        track.push(k);
        Object.assign(rows[k], {
          copy:tracks.length, prev:pred[k], next:next[k],
          transfer:next[k] === -1 ? null : gaps[k][next[k]]
        });
      }
    }
    const proof = witness(gaps, pred, next);
    check(tracks.length === copies && proof.ins.length - proof.outs.length === copies, "internal");
    const margin = copies === rows.length ? null : levels[lo];
    return {rows, tracks, copies, crosses, margin, proof, peak:simultaneous(rows)};
  }
  const api = {FORMAT, MAX, LAST, BYTES, LABEL, Fault, two, clock, time, duration,
    validate, decode, encode, append, passage, solve};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else host.Plateau = api;
})(globalThis);
