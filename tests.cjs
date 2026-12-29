"use strict";
// node --test tests.cjs · Aucun paquet à installer
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const P = require("./plateau.js"), C = require("./conduite.js");
const simple = () => C.example("case"), difficult = () => C.example("lights");
const bytes = s => new TextEncoder().encode(s);
const fails = (fn,code) => assert.throws(fn,e => e instanceof P.Fault && e.code === code);
const score = p => [p.copies,p.crosses,p.margin];

test("La valise, les lanternes et le tableur se rouvrent et donnent les comptes de la notice.",()=>{
  const example=f=>fs.readFileSync(path.join(__dirname,"exemples",f));
  assert.deepEqual(P.decode(example("valise.json")),simple());
  assert.deepEqual(P.decode(example("lanternes.json")),difficult());
  const doc=P.append({...C.example("blank"),name:"Atlas",reset:3,cross:7},example("atlas.tsv").toString("utf8"));
  assert.deepEqual(score(P.solve(doc)),[2,1,31]);
  doc.cues[1].at=99;
  assert.deepEqual(score(P.solve(doc)),[1,2,0]);
});

test("Couper la danse exige un foulard de plus, sauf si on rouvre le passage à temps.",()=>{
  const file=fs.readFileSync(path.join(__dirname,"exemples","foulard.json"));
  const doc=P.decode(file);
  assert.deepEqual(doc,C.example("scarf"));
  assert.equal(P.encode(doc),file.toString("utf8").replaceAll("\r\n","\n"));
  for(const lang of ["fr","en"]){
    const d=C.example("scarf",lang);
    const full=P.solve(d);
    assert.deepEqual(score(full),[1,0,0]);
    assert.deepEqual(full.rows.map(r=>r.at),[1,13,18]);
    assert.deepEqual(full.rows.map(r=>r.copy),[1,1,1]);
    d.cues=d.cues.filter(c=>c.at!==13);
    assert.equal(P.solve(d).copies,2);
    d.closed=false;
    assert.deepEqual(score(P.solve(d)),[1,1,0]);
    d.cross=6;
    assert.equal(P.solve(d).copies,2);
  }
});

test("La valise revient juste à temps. Une seconde de plus exige deux valises.", () => {
  const d = simple(), p = P.solve(d);
  assert.deepEqual(p.tracks,[[0,1,2,3]]);
  assert.deepEqual(score(p),[1,1,0]);
  assert.deepEqual(p.rows[0].transfer,{other:true,wait:23,need:23,margin:0,blocked:false,ok:true});
  d.cross++;
  assert.equal(P.solve(d).copies,2);
  d.cross--;
  d.closed=true;
  assert.deepEqual(score(P.solve(d)),[2,0,11]);
});

test("Huit entrées. Le premier exemplaire disponible coûte une lanterne de trop.", () => {
  const d=difficult(), greedy=[];
  for (const r of d.cues) {
    const i=greedy.findIndex(a=>r.at>=a.off+d.reset+(a.to===r.from?0:d.cross));
    greedy[i<0?greedy.length:i]=r;
  }
  assert.equal(greedy.length,3);
  const p=P.solve(d);
  assert.deepEqual(p.tracks,[[0,3,4,6],[1,2,5,7]]);
  assert.deepEqual(score(p),[2,3,0]);
  assert.equal(P.solve({...d,cross:19}).copies,3);
  assert.deepEqual(score(P.solve({...d,closed:true})),[4,0,1]);
});

test("Gestes en parallèle au départ immédiat. Deux opérations jointives ne se chevauchent pas.",()=>{
  const d=difficult();
  assert.deepEqual(P.solve(d).peak,{at:42,copies:[1,2]});
  assert(C.text(d,"fr").includes("À 00:42, 2 préparations en parallèle (#01, #02)"));
  const pair={...simple(),reset:5,cross:0,cues:[[0,10],[1,15],[16,30],[20,31]].map(([at,off],i)=>
    ({name:String(i),at,off,from:"J",to:"J"}))};
  assert.equal(P.solve(pair).peak,null);
  pair.cues[1].off--;
  assert.deepEqual(P.solve(pair).peak,{at:14,copies:[1,2]});
  assert.equal(P.solve({...pair,reset:0}).peak,null);
});

test("Donner une lanterne pendant la traversée de l'autre. Le pic reste à 00:42.",()=>{
  for (const lang of ["fr","en"]) {
    const d=difficult(), r=C.sheet(d,lang);
    assert.match(r.warning,/00:42/);
    const notes=r.events.filter(e=>!e.take && e.after);
    const note=lang==="fr" ?
      "#01 en traversée vers Cour jusqu’à 00:53 (si on commence dès la sortie)." :
      "#01 crossing to Stage left until 00:53 (if work starts on exit).";
    assert.deepEqual(notes.map(e=>[e.s,e.copy,e.after,e.tight]),[[50,"02",note,false]]);
    const lines=C.text(d,lang).split("\r\n");
    const i=lines.findIndex(l=>l.startsWith("00:50   #02"));
    assert(i>0);
    assert.equal(lines[i+1],"     "+note);
    assert.equal(C.sheet(simple(),lang).events.some(e=>!e.take && e.after),false);
  }
});

test("Seule l'activité au top compte. La pièce prête attend encore huit secondes.",()=>{
  const d={...simple(),reset:4,cross:11,cues:[
    {name:"Sortie",at:0,from:"J",off:20,to:"C"},
    {name:"Don",at:26,from:"J",off:50,to:"C"},
    {name:"Suite",at:43,from:"J",off:60,to:"C"}
  ]};
  function note(at,lang="fr") {
    d.cues[1].at=at;
    const r=C.sheet(d,lang);
    assert.equal(r.warning,""); // Une seule préparation, même au milieu du don.
    return r.events.find(e=>!e.take && e.name==="Don").after;
  }
  assert.equal(note(19),"");
  assert.match(note(20),/^#01 en remise en état à Cour, puis traversée/);
  assert.match(note(23,"en"),/^#01 being reset at Stage left, then crossing/);
  assert.match(note(24),/^#01 en traversée vers Jardin jusqu’à 00:35/);
  assert.match(note(34,"en"),/^#01 crossing to Stage right until 00:35/);
  assert.equal(note(35),"");
  assert.deepEqual(P.solve(d).tracks,[[0,2],[1]]);
  assert.equal(note(36,"en"),"");
  d.reset=0;
  assert.match(note(20),/^#01 en traversée/);
  d.cross=0;
  assert.equal(note(20),"");
  d.reset=4;
  assert.match(note(20),/^#01 en remise en état à Cour jusqu’à 00:24/);
  assert.equal(note(24),"");
  d.closed=true;
  assert.equal(note(20),""); // Aucune reprise possible après la sortie à Cour.
  d.cues[2].from="C";
  assert.match(note(20,"en"),/^#01 being reset at Stage left until 00:24/);
  assert.equal(note(24),"");
});

test("Un repère par seconde de don, même pour 60 entrées. Les phases restent distinctes.",()=>{
  const list=(n,at,off,key)=>Array.from({length:n},(_,i)=>({name:key+i,at,off,from:"J",to:"C"}));
  function notes(n,lang) {
    const d={...simple(),reset:4,cross:11,cues:[
      ...list(n,0,10,"A"),...list(n,1,20,"B"),...list(60-4*n,21,60,"Don"),...list(2*n,40,68,"Suite")
    ]};
    const r=C.sheet(d,lang), active=r.events.filter(e=>!e.take && e.after);
    assert.equal(r.events.length,120);
    assert.equal(active.length,1);
    assert.equal(active[0].s,21);
    assert.equal(C.text(d,lang).split(active[0].after).length,2);
    return active[0].after;
  }
  assert.match(notes(1,"fr"),/^À 00:21 · #02 en remise en état, #01 en traversée/);
  assert.match(notes(1,"en"),/^At 00:21 · #02 being reset, #01 crossing/);
  assert.match(notes(14,"fr"),/^À 00:21 · 14 objets en remise en état, 14 objets en traversée/);
  assert.match(notes(14,"en"),/^At 00:21 · 14 props being reset, 14 props crossing/);
});

test("Pas de trajet implicite. Seul le plateau permet ce changement de côté.",()=>{
  const d={...simple(),closed:true,reset:0,cues:[
    {name:"A",at:1,from:"J",off:5,to:"J"},
    {name:"B",at:5,from:"J",off:7,to:"C"},
    {name:"C",at:7,from:"C",off:8,to:"J"}
  ]};
  assert.deepEqual(score(P.solve(d)),[1,0,0]);
  d.cues.splice(1,1);
  assert.equal(P.solve(d).copies,2);
});

test("Les conditions s'appliquent même aux relais à la seconde près.",()=>{
  const d=simple();
  d.cues.length=2;
  d.cues[1].at=42;
  d.cross=d.reset=0;
  assert.deepEqual(score(P.solve(d)),[1,1,0]);
  const e=C.sheet(d,"fr").events;
  assert.deepEqual(e.filter(x=>x.s===42).map(x=>x.verb),["Reprendre","Donner"]);
  assert.deepEqual(score(P.solve({...d,closed:true})),[2,0,null]);
  d.cues[0].off++;
  assert.equal(P.solve(d).copies,2);
});

test("Deux sorties concurrentes, priorité à la marge la plus courte.",()=>{
  const d={...simple(),reset:1,cues:[[2,10],[3,20],[30,50],[40,55]].map(([at,off],i)=>
      ({name:String(i),from:"C",to:"C",at,off}))};
  assert.deepEqual(score(P.solve(d)),[2,0,19]);
  d.cues[0].to="J";
  d.cues[3].from="J";
  d.cross=0;
  assert.deepEqual(score(P.solve(d)),[2,0,9]);
});

test("Tri stable, aucune modification de l'entrée, limites, brouillon vide.",()=>{
  const d=simple();
  d.cues.reverse();
  const before=JSON.stringify(d), p=P.solve(d);
  assert.equal(JSON.stringify(d),before);
  assert.deepEqual(p.rows.map(r=>r.index),[3,2,1,0]);
  assert.deepEqual(P.solve(d),p);
  d.cues=[];
  assert.deepEqual(score(P.solve(d)),[0,0,null]);
  fails(()=>C.text(d,"fr"),"empty");
  for (let i=0;i<P.MAX;i++) d.cues.push({name:String(i),from:"J",to:"C",at:0,off:P.LAST});
  assert.equal(P.solve(d).copies,P.MAX);
  d.cues.push({...d.cues[0]});
  fails(()=>P.solve(d),"many");
});

test("Soixante entrées très reliées, une seule suite si l'on garde le minimum.",()=>{
  const cues=Array.from({length:60},(_,i)=>({
    name:"R"+i,at:i*90,off:i*90+30,from:"C",to:"J"
  }));
  const d={...simple(),cues};
  const p=P.solve(d);
  assert.deepEqual(score(p),[1,59,37]);
  assert.deepEqual(p.tracks[0],cues.map((_,i)=>i));
  assert.equal(P.solve({...d,closed:true}).copies,60);
  assert.equal(C.sheet(d,"en").events.length,120);
});

test("Saisie en minutes et secondes, ou en secondes entières.",()=>{
  assert.equal(P.time(" 1:05 "),65);
  assert.equal(P.time("065"),65);
  assert.equal(P.time("00:00"),0);
  assert.equal(P.time("599:59"),P.LAST);
  assert.equal(P.clock(6012),"100:12");
  for (const s of ["", "1:60","-2","1:5","00:01:03","600:00","2.5","3e2","2 4"]) fails(()=>P.time(s),"time");
  for(const s of ["", "5 s","-1","3601","1.0","00:40"]) fails(()=>P.duration(s),"duration");
});

test("Fichiers stricts, y compris les doublons échappés et les noms qui ressemblent à du JSON.",()=>{
  const d=simple();
  d.name='Plan {"reset":2} [A] \\ "at":0';
  d.cues[0].name='Les clés “}” 🧳';
  const s=P.encode(d);
  assert.deepEqual(P.decode(bytes(s)),d);
  for (const f of [
    s.replace('"reset":','"reset": 1, "reset":'),
    s.replace('"at":','"\\u0061t": 12, "at":'),
    s.replace('"cross":','"cro\\u0073s": 18,"cross":')
  ]) fails(()=>P.decode(bytes(f)),"duplicate");
  for(const n of ["1.0000000000000000001","2e0","-1","123456789123456"]) {
    fails(()=>P.decode(bytes(s.replace('"reset": 5','"reset": '+n))),"integer");
  }
  fails(()=>P.decode(new Uint8Array([255,254])),"json");
  fails(()=>P.decode(new Uint8Array(P.BYTES+1)),"large");
  fails(()=>P.decode(bytes(s.slice(0,-3))),"json");
  fails(()=>P.decode(bytes('{"__proto__":0}')),"shape");
  fails(()=>P.validate({...d,format:"inconnu"}),"format");
  fails(()=>P.validate({...d,extra:null}),"shape");
});

test("Le même document réordonné ne crée pas une modification fantôme.",()=>{
  const d=simple(), reverse=o=>Object.fromEntries(Object.entries(o).reverse());
  const reordered=reverse({...d,cues:d.cues.map(reverse)});
  assert.equal(P.encode(d),P.encode(P.decode(bytes(JSON.stringify(reordered)))));
  reordered.cues.reverse();
  assert.notEqual(P.encode(d),P.encode(reordered));
});

test("Vérification des repères et de l'ordre des temps.",()=>{
  const d=simple();
  for (const s of [" ","\u200b","A\nB","\u202eX","\ud800","z".repeat(41)]) fails(()=>P.validate({...d,name:s}),"label");
  d.cues[0].name="Écho";
  d.cues[1].name="E\u0301cho";
  fails(()=>P.validate(d),"repeat");
  d.cues[1].name="B";
  d.cues[1].from="SL";
  fails(()=>P.validate(d),"wing");
  d.cues[1].from="C";
  d.cues[1].off=d.cues[1].at;
  fails(()=>P.validate(d),"order");
});

test("Texte et conduite partagent les numéros, l'ordre et les gestes dans les deux langues.",()=>{
  const d=simple();
  assert.equal(C.words("en").side("J"),"Stage right");
  assert.equal(C.words("en").side("C"),"Stage left");
  for (const lang of ["fr","en"]) {
    const sheet=C.sheet(d,lang), txt=C.text(d,lang);
    assert.equal(sheet.events.length,8);
    assert.equal(sheet.events[1].time,"00:42");
    assert.equal(sheet.events[1].tight,true);
    assert.equal(sheet.events.at(-1).after,lang==="fr"?"Ranger":"Put away");
    assert.match(sheet.events[1].after,/01:05/);
    assert(txt.includes("Le guichet")&&txt.includes("Quai trois"));
    assert(txt.includes(lang==="fr"?"Passer à Jardin":"Cross to Stage right"));
    assert(!txt.includes("undefined"));
  }
});

test("Coller cinq colonnes en bloc. Côtés français et anglais, ligne fautive et reprise.",()=>{
  const d=simple(), before=P.encode(d);
  const a="Bleu\t03:00\tStage left\t200\tJardin", b="Rose\t210\tsr\t215\tc";
  const pasted=P.append(d,a+"\r\n"+b+"\r\n");
  assert.deepEqual(pasted.cues.slice(-2),[
    {name:"Bleu",at:180,from:"C",off:200,to:"J"},
    {name:"Rose",at:210,from:"J",off:215,to:"C"}]);
  assert.throws(()=>P.append(d,a+"\n"+b.replace("215","202")),e=>e.code==="order"&&e.row===1);
  fails(()=>P.append(d,a+"\n"+a),"repeat");
  fails(()=>P.append(d,b.replace("sr","left")),"wing");
  fails(()=>P.append(d,"Pas de tableau"),"columns");
  fails(()=>P.append(d,"é".repeat(32769)),"large");
  assert.equal(P.encode(d),before);
});

// Oracle différent du calcul du logiciel. Affecter à chaque entrée un objet
// déjà arrivé ou un nouvel objet. Aucune matrice ni optimisation par coûts.
function exhaustive(d) {
  const list = d.cues.slice().sort((a,b)=>a.at-b.at);
  const tails=[];
  let best=[Infinity, Infinity, -1];
  function walk(i,moves,min) {
    if(tails.length>best[0]) return;
    if(i===list.length) {
      if(tails.length<best[0] || (tails.length===best[0] &&
        (moves<best[1] || (moves===best[1] && min>best[2])))) best=[tails.length,moves,min];
      return;
    }
    const b=list[i];
    for(let k=0;k<tails.length;k++){
      const a=tails[k], change=a.to!==b.from;
      if(change&&d.closed) continue;
      const ready=a.off+d.reset+(change?d.cross:0);
      if(ready>b.at) continue;
      tails[k]=b;
      walk(i+1,moves+Number(change),Math.min(min,b.at-ready));
      tails[k]=a;
    }
    tails.push(b);
    walk(i+1,moves,min);
    tails.pop();
  }
  walk(0,0,Infinity);
  if(best[2]===Infinity) best[2]=null;
  return best;
}

test("600 conduites confrontées à l'énumération. Contrôle du certificat et des trajets.",()=>{
  let seed=72331;
  const pick=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
  const side=()=>pick(2)?"C":"J";
  for(let r=0;r<600;r++){
    const d={...simple(),cross:pick(12),reset:pick(6),closed:pick(4)===0,cues:[]};
    const n=1+pick(8);
    for(let j=0;j<n;j++){
      const at=pick(45);
      d.cues.push({name:"Q"+j,at,off:at+1+pick(10),from:side(),to:side()});
    }
    const p=P.solve(d);
    assert.deepEqual(score(p),exhaustive(d),"jeu "+r);
    const {ins,outs}=p.proof;
    const feasible=(a,b)=>a.off+d.reset+(a.to===b.from?0:d.closed?Infinity:d.cross)<=b.at;
    const exits=p.rows.map((_,i)=>i).filter(i=>ins.some(j=>feasible(p.rows[i],p.rows[j])));
    assert.deepEqual(exits,outs);
    assert.equal(ins.length-outs.length,p.copies);
    assert.deepEqual(p.tracks.flat().sort((a,b)=>a-b),Array.from({length:n},(_,i)=>i));
    let moves=0,least=Infinity;
    p.tracks.forEach((track,k)=>track.forEach((j,l)=>{
      const a=p.rows[j], b=p.rows[track[l+1]];
      assert.equal(a.copy,k+1);
      if(!b) return;
      assert(feasible(a,b));
      if(a.to!==b.from) moves++;
      least=Math.min(least,b.at-a.off-d.reset-(a.to!==b.from?d.cross:0));
    }));
    assert.equal(moves,p.crosses);
    assert.equal(least===Infinity?null:least,p.margin);
  }
});
