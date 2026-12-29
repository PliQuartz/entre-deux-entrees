/* Entre deux entrées · Fiches de répétition et exemples fictifs */
(function (host) {
  "use strict";
  const node = typeof module !== "undefined" && module.exports;
  const P = node ? require("./plateau.js") : host.Plateau;
  const {two,clock} = P;

  function example(key = "case", lang = "fr") {
    const tr = (f,e) => lang === "en" ? e : f;
    const doc = {format:P.FORMAT, name:"", reset:5, cross:18, closed:false, cues:[]};
    const add = (fr, en, at, from, off, to) => {
      doc.cues.push({name:tr(fr,en), at, from, off, to});
    };
    if (key === "case") {
      doc.name = tr("Valise bleue", "Blue suitcase");
      add("Le guichet","Ticket office",12,"J",42,"C");
      add("Quai trois","Platform three",65,"J",84,"J");
      add("Le départ","Departure",100,"J",124,"C");
      add("Les adieux","Farewell",139,"C",155,"C");
    } else if (key === "lights") {
      doc.name = tr("Lanterne de papier","Paper lantern");
      add("La veille","The watch",10,"J",30,"J");
      add("Le marché","The market",20,"C",42,"J");
      add("Les étals","The stalls",50,"J",82,"C");
      add("La barque","The boat",53,"C",78,"C");
      add("Le pont","The bridge",101,"J",120,"C");
      add("La digue","The sea wall",109,"C",149,"J");
      add("Les lucioles","Fireflies",145,"J",181,"C");
      add("Le matin","Daybreak",155,"J",184,"J");
    } else if (key === "scarf") {
      doc.name=tr("Foulard","Scarf");
      doc.reset=2;
      doc.cross=5;
      doc.closed=true;
      add("Écho","Echo",18,"C",24,"C");
      add("Conseil","Council",1,"J",11,"J");
      add("Danse","Dance",13,"J",16,"C");
    } else if (key === "blank") {
      return doc;
    } else throw new P.Fault("format");
    return P.validate(doc);
  }

  function words(lang) {
    const en = lang === "en", tr = (f,e) => en ? e : f;
    const side = s => s === "J" ? tr("Jardin","Stage right") : tr("Cour","Stage left");
    const short = s => s === "J" ? tr("J","SR") : tr("C","SL");
    const count = n => n + " " + (tr(n < 2 ? "exemplaire" : "exemplaires", n === 1 ? "copy" : "copies"));
    const moves = n => n + " " + (tr(n < 2 ? "traversée" : "traversées", n === 1 ? "crossing" : "crossings"));
    const slack = n => n === 0 ? tr("Sans marge","No spare time") :
      tr("Marge de ","Spare time ") + n + " s";
    const prep = n => tr("Remise en état","Reset") + " " + n + " s";
    const route = doc => doc.closed ? tr("Passage fermé","Crossover closed") :
      tr("Traversée","Crossover") + " " + doc.cross + " s";
    const key = tr("Vue de la salle · Jardin à gauche, Cour à droite",
                   "Audience view · Stage right on your left, Stage left on your right");
    const note = tr("Top commun à 00:00. Après chaque sortie suivie d’une reprise, commencez la remise en état aussitôt, puis traversez si indiqué. Vérifiez les temps et les personnes disponibles en répétition. Les trajets peuvent se chevaucher.",
      "Use the same 00:00 cue throughout. After each exit with a reuse, start the reset at once, then cross if shown. Check times and crew availability in rehearsal. Moves can overlap.");
    const busy = peak => {
      if(!peak) return "";
      const n=peak.copies.length;
      const ids=n<=6?" ("+peak.copies.map(i=>"#"+two(i)).join(", ")+")":"";
      return tr("À ","At ")+clock(peak.at)+", "+n+
        tr(" préparations en parallèle"," resets or crossings overlap")+ids+
        tr(" si vous commencez dès chaque sortie. Vérifiez l’équipe.",
           " if work starts at each exit. Check crew availability.");
    };
    return {en,tr,side,short,count,moves,slack,prep,route,key,note,busy};
  }

  // Un exemplaire donné est déjà prêt, même à marge nulle. Les préparations
  // encore en cours à ce top concernent donc forcément d'autres objets.
  function alongside(plan,doc,at,{tr,side}) {
    const active = plan.rows.filter(r => r.transfer && r.off <= at && at < r.off + r.transfer.need);
    if (!active.length) return "";
    const reset = active.filter(r => at < r.off + doc.reset);
    const crossing = active.filter(r => at >= r.off + doc.reset);
    function group(rows,phase) {
      const ids = active.length <= 2 ?
        rows.map(r => "#" + two(r.copy)).sort().join(tr(" et "," and ")) :
        rows.length + (rows.length === 1 ? tr(" objet"," prop") : tr(" objets"," props"));
      return ids + phase;
    }
    const parts = [];
    if (reset.length) parts.push(group(reset,tr(" en remise en état"," being reset")));
    if (crossing.length) parts.push(group(crossing,tr(" en traversée"," crossing")));
    let detail = parts.join(", ");
    if (active.length === 1) {
      const r = active[0];
      detail += reset.length ? tr(" à "," at ") + side(r.to) :
        tr(" vers "," to ") + side(plan.rows[r.next].from);
      detail += reset.length && r.transfer.need > doc.reset ?
        tr(", puis traversée",", then crossing") :
        tr(" jusqu’à "," until ") + clock(r.off + r.transfer.need);
    }
    return detail + tr(" (si on commence dès la sortie)."," (if work starts on exit).");
  }

  // Une seule liste de gestes alimente l'écran, l'impression et le texte.
  function sheet(doc,lang) {
    const plan = P.solve(doc);
    if (!plan.rows.length) throw new P.Fault("empty");
    const w = words(lang);
    const {tr,side,prep,route,key,count,moves,slack,note,busy} = w;
    const preset = plan.tracks.map(track => {
      const c = plan.rows[track[0]];
      return {copy:two(c.copy), side:side(c.from), time:clock(c.at), name:c.name};
    });
    const events = [];
    for (const c of plan.rows) {
      const copy = two(c.copy), name = c.name;
      events.push({s:c.at, time:clock(c.at), take:false, copy, name,
        side:side(c.from), verb:tr("Donner","Give"), after:"", tight:false});
      const g = c.transfer, n = plan.rows[c.next];
      let after = tr("Ranger","Put away");
      if (g) {
        const move = g.other ? tr("Passer à ","Cross to ") + side(n.from) + " (" + doc.cross + " s)" :
          tr("Rester à ","Stay at ") + side(n.from);
        after = prep(doc.reset) + " · " + move + " · " + tr("Prêt à ","Ready at ") +
          clock(c.off + g.need) + tr(" pour "," for ") + n.name + " (" + clock(n.at) + ") · " + slack(g.margin);
      }
      events.push({s:c.off, time:clock(c.off), take:true, copy, name,
        side:side(c.to), verb:tr("Reprendre","Collect"), after, tight:!!g && g.margin === 0});
    }
    events.sort((a,b) => a.s - b.s || Number(b.take) - Number(a.take) || Number(a.copy) - Number(b.copy));
    // Les sorties précèdent les entrées. Une note commune par top, même
    // lorsque plusieurs exemplaires doivent être donnés à la même seconde.
    for (const [i,e] of events.entries()) {
      if (e.take || (i && !events[i-1].take && events[i-1].s === e.s)) continue;
      e.after = alongside(plan,doc,e.s,w);
      if (e.after && events[i+1]?.s === e.s) e.after = tr("À ","At ") + e.time + " · " + e.after;
    }
    const headings = {
      title:tr("Feuille de régie","Backstage run sheet"),
      start:tr("Avant le lever","Preset"),
      running:tr("En jeu","Running order"),
      time:tr("Min:s","Min:s"),
      wing:tr("Côté","Wing"),
      item:tr("Objet","Prop"),
      action:tr("Geste et repère","Action and cue"),
      cue:tr("Première entrée","First entrance")
    };
    const info = [count(plan.copies), prep(doc.reset), route(doc), moves(plan.crosses)];
    if (plan.margin !== null) info.push(tr("Marge minimale ","Least spare time ") + plan.margin + " s");
    return {title:doc.name, headings, settings:info.join("  ·  "), key, note, warning:busy(plan.peak), preset, events};
  }
  function text(doc,lang) {
    const r = sheet(doc,lang), h = r.headings;
    const out = [h.title.toUpperCase() + "   /   " + r.title, r.settings, r.key, r.note];
    if(r.warning) out.push("! "+r.warning);
    out.push("", h.start.toUpperCase());
    for (const c of r.preset) out.push("#" + c.copy + "   " + c.side + "   " + c.time + "   " + c.name);
    out.push("", h.running.toUpperCase());
    for (const c of r.events) {
      out.push(c.time + "   #" + c.copy + "   " + c.side + "   " + c.verb + " · " + c.name);
      if (c.after) out.push((c.tight ? "   ! " : "     ") + c.after);
    }
    out.push("", "PliQuartz · Entre deux entrées", "");
    return out.join("\r\n");
  }
  const api = {example,words,sheet,text};
  if (node) module.exports = api;
  else host.Conduite = api;
})(globalThis);
